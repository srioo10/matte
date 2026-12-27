// Reading the modern sites: one that answers, one that doesn't, and the week they're kept.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { test } from 'node:test';
test('a site is read as it is now and kept, one that is down is left out', async () => {
  let asked = 0; const s = http.createServer((q, r) => { asked++; if (q.url === '/down') { r.writeHead(500); return r.end(); } r.writeHead(200, { 'content-type': 'text/html' }); r.end('<style>body{background:#101418;color:#eee}.btn{background:#ff5a1f;border-radius:3px}h1{font-family:Georgia,serif}</style><h1>x</h1>'); }); await new Promise(r => s.listen(0, '127.0.0.1', r)); const at = `http://127.0.0.1:${s.address().port}`, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-modern-')), keep = path.join(dir, 'modern.json');
  process.env.MATTE_SITES = `${at}/ ${at}/down`; const { modern } = await import('../borrow.mjs'); const l = await modern(keep); assert.equal(l.length, 1); assert.equal(l[0].k.page, '#101418'); assert.equal(l[0].k.round, 3); assert.equal(l[0].k.font, 'serif');
  await new Promise(r => setTimeout(r, 30)); const n = asked; assert.equal((await modern(keep)).length, 1); assert.equal(asked, n + 1); s.close(); fs.rmSync(dir, { recursive: true });      // only the one that was down is asked again
});
