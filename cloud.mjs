// node cloud.mjs "message"  -> commits this checkout, pushes its branch, waits for the cloud render of job.json, downloads into out/
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
process.chdir(import.meta.dirname);
const GH = 'C:/Program Files/GitHub CLI/gh.exe', REPO = 'unmedicatedmohan25-prog/blocky-render';
const run = (c, a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
JSON.parse(fs.readFileSync('job.json'));
const br = run('git', ['branch', '--show-current']); if (!br.startsWith('anime/')) throw new Error('wrong branch ' + br);
run('git', ['add', '-A']);
run('git', ['commit', '-q', '--allow-empty', '-m', (process.argv[2] || 'anime preview') + '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>']);
run('git', ['push', '-q', '-u', 'origin', br]);
const sha = run('git', ['rev-parse', 'HEAD']); let r;
for (let i = 0; i < (+process.env.WAIT_MIN || 60) * 10; i++) {
  await sleep(6);
  try { r = JSON.parse(run(GH, ['run', 'list', '-R', REPO, '--commit', sha, '--json', 'databaseId,status,conclusion']))[0]; } catch { continue; }
  if (r?.status === 'completed') break;
}
if (!r) { console.log('no cloud run found for ' + sha); process.exit(1); }
if (r.status !== 'completed') { console.log('still running: ' + r.databaseId); process.exit(1); }
const tmp = path.resolve('out/_dl'); let ok = false;
for (let i = 0; i < 4 && !ok; i++) {
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  try { run(GH, ['run', 'download', String(r.databaseId), '-R', REPO, '-D', tmp]); ok = true; } catch { await sleep(4); }
}
if (!ok) { console.log('DOWNLOAD FAILED for run ' + r.databaseId + ' (files in out/ are old)'); process.exit(1); }
let n = 0;
for (const d of fs.readdirSync(tmp)) for (const f of fs.readdirSync(path.join(tmp, d))) {
  const src = path.join(tmp, d, f);
  if (f.startsWith('log-')) { const s = fs.readFileSync(src, 'utf8').trim(); if (s) console.log(s.slice(0, 2500)); continue; }
  const to = /^f\d{5}\.jpg$/.test(f) ? 'out/frames' : 'out'; fs.mkdirSync(to, { recursive: true }); fs.renameSync(src, path.join(to, f)); n++;
}
console.log(`run ${r.databaseId} ${r.conclusion}: ${n} files in out/`);
