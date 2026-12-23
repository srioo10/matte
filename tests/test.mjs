// node --test tests/   (the browser tests need a Chromium: set CHROME or have Playwright's)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process';
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-test-')); Object.assign(process.env, { MATTE_HOME: home, MATTE_NO_OPEN: '1', MATTE_WAIT: '8000' });
const M = await import('../looks.mjs'), { answer } = await import('../server.mjs'), { browser } = await import('./browser.mjs');
const DEMO = new URL('../demo/index.html', import.meta.url).pathname, call = async (name, args = {}) => (await answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result, say = async (...a) => (await call(...a)).content[0].text, link = t => /http:\S+/.exec(t)[0];
const B = await browser(), R = "document.querySelector('#matte-ui').shadowRoot"; test.after(async () => { await B?.close(); fs.rmSync(home, { recursive: true, force: true }); setTimeout(() => process.exit(), 50).unref(); });

test('every word leads to four different looks that exist', () => { for (const [w, l] of Object.entries(M.WORDS)) { assert.equal(new Set(l).size, 4, w); l.forEach(x => assert.ok(M.LOOKS[x], x)); } });
test('"not dark" is not dark, and "too busy" is about busy', () => { assert.ok(!M.meaning('not too dark please').looks.some(l => M.LOOKS[l].k.dark)); assert.equal(M.meaning('it looks too busy').looks[0], 'quiet'); assert.deepEqual(M.meaning('kawaii').looks, []); });
test('colours survive the trip to OKLCH and back', () => { for (const c of [{ r: 0, g: 0, b: 0, a: 1 }, { r: 255, g: 255, b: 255, a: 1 }, { r: 15, g: 123, b: 95, a: 1 }, { r: 250, g: 10, b: 200, a: .5 }]) { const d = M.toRgb(M.toLch(c)); for (const k of 'rgb') assert.ok(Math.abs(c[k] - d[k]) <= 1); } });
test('text stays readable in every look, at every strength', () => {
  const s = (bg, color, extra = {}) => ({ backgroundColor: bg, backgroundImage: 'none', color, fontSize: '16px', fontWeight: '400', boxShadow: 'none', borderTopLeftRadius: '6px', borderTopWidth: '0px', borderTopColor: color, padding: '10px', height: 40, ...extra });
  for (const [id, l] of Object.entries(M.LOOKS)) for (const n of [.3, 1, 1.5]) for (const [bg, fg, under, page] of [['rgb(255, 255, 255)', 'rgb(90, 100, 110)', { r: 250, g: 250, b: 250, a: 1 }, 'light'], ['rgb(15, 123, 95)', 'rgb(255, 255, 255)', { r: 255, g: 255, b: 255, a: 1 }, 'light'], ['rgb(20, 22, 26)', 'rgb(200, 200, 205)', { r: 10, g: 10, b: 12, a: 1 }, 'dark']]) for (const role of ['surface', 'button']) {
    const before = M.ratio(M.parse(fg), M.parse(bg)), { out, behind } = M.turn(s(bg, fg, { was: M.parse(bg) }), role, M.knobs(l.k, n), under, page), t = out.color ? (out.color[0] === '#' ? { r: parseInt(out.color.slice(1, 3), 16), g: parseInt(out.color.slice(3, 5), 16), b: parseInt(out.color.slice(5, 7), 16), a: 1 } : M.parse(out.color)) : M.parse(fg);
    assert.ok(M.ratio(t, behind) >= Math.min(4.5, before) - .12, `${id} ${n} ${role} on ${bg}: ${M.ratio(t, behind).toFixed(2)}`);
  }
});
test('it speaks the new protocol and the one with a handshake', async () => {
  const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' }, d = await answer({ id: 1, method: 'server/discover', params: { _meta: meta } }); assert.deepEqual(d.result.supportedVersions, ['2026-07-28']); assert.equal(d.result.resultType, 'complete');
  assert.deepEqual((await answer({ id: 1, method: 'tools/list', params: { _meta: { 'io.modelcontextprotocol/protocolVersion': '1999-01-01' } } })).error.data.supported, ['2026-07-28']); assert.equal((await answer({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })).result.protocolVersion, '2025-06-18');
  const l = (await answer({ id: 1, method: 'tools/list' })).result; assert.equal(l.tools.length, 4); assert.equal(l.resultType, undefined); assert.equal(await answer({ method: 'notifications/initialized' }), undefined); assert.equal((await answer({ id: 1, method: 'nope' })).error.code, -32601); assert.equal((await call('show_looks', { page: 'x' })).isError, true);
});
test('it runs as a program and survives rubbish', async () => {
  const p = spawn(process.execPath, [new URL('../server.mjs', import.meta.url).pathname]); let out = ''; p.stdout.on('data', d => out += d); p.stdin.write('rubbish\n{"jsonrpc":"2.0","id":7,"method":"ping"}\n'); while (out.split('\n').length < 3) await new Promise(r => setTimeout(r, 20)); p.stdin.end(); const [a, b] = out.trim().split('\n').map(JSON.parse); assert.equal(a.error.code, -32700); assert.equal(b.id, 7); assert.equal(await new Promise(r => p.on('exit', r)), 0);
});
test('it only opens pages from this computer', async () => { for (const page of ['https://example.com/', 'http://169.254.169.254/latest', 'http://localhost.evil.com/']) { const r = await call('show_looks', { page, words: 'matte' }); assert.ok(r.isError, page); } assert.match(await say('show_looks', { page: '/no/such/page.html', words: 'matte' }), /There is no/); });
test('nobody else can read the page, pick for you or leave the folder', async () => {
  const url = new URL(link(await say('show_looks', { page: DEMO, words: 'matte' }))), get = (p, headers = {}, method = 'GET') => new Promise(ok => http.request({ host: '127.0.0.1', port: url.port, path: p, method, headers }, r => { r.resume(); ok(r.statusCode); }).end());
  assert.equal(await get('/index.html'), 200); assert.equal(await get('/index.html', { host: 'evil.com' }), 403); assert.equal(await get('/__matte/pick', {}, 'POST'), 403); assert.equal(await get('/__matte/next', { 'x-matte': 'wrong' }), 403); assert.ok([403, 404].includes(await get('/../server.mjs'))); assert.ok([403, 404].includes(await get('/..%2fserver.mjs')));
});
const open = async words => { const p = await B.page(link(await say('show_looks', words))); await p.until(`${R}.querySelectorAll('.look').length`); return p; };
test('you pick, the code gets written, and the check agrees', { skip: !B }, async () => {
  const dir = fs.mkdtempSync(path.join(home, 'site-')), f = path.join(dir, 'index.html'); fs.copyFileSync(DEMO, f); const p = await open({ page: f, words: 'a matte finish please' });
  await p.run(`${R}.querySelector('#use').click()`); const told = await say('wait_for_pick'); assert.match(told, /Paper matte/); assert.match(told, /article\.card/); assert.ok(!/#matte/.test(told)); assert.match(await say('check_page'), /don't:/);
  const rules = await p.run(`const m = window.__matteDebug; m.tag(); return m.spec(m.wear({ ...m.knobs('paper'), motion: false })).rules`), css = rules.map(r => `${r.sel}{${r.change.map(c => `${c.p}:${c.to}`).join(';')}}`).join('\n');
  const put = extra => fs.writeFileSync(f, fs.readFileSync(DEMO, 'utf8').replace('</head>', `<style>${css}${extra}</style></head>`)); put(''); assert.match(await say('check_page'), /^All \d+ values match/); put('article.card{box-shadow:0 9px 30px #000;border-radius:10px}'); const off = await say('check_page'); assert.match(off, /article\.card box-shadow: should be none/); assert.match(off, /, 1 don't/); await p.close();
});
test('it remembers what your word means, and how strong', { skip: !B }, async () => {
  const p = await open({ page: DEMO, words: 'make it pop' }); await p.run(`${R}.querySelectorAll('.look')[3].click(); const s = ${R}.querySelector('#strength'); s.value = 60; s.dispatchEvent(new Event('input')); ${R}.querySelector('#use').click()`); assert.match(await say('wait_for_pick'), /Neo-brutalist" at 60%/); await p.close();
  const again = await say('show_looks', { page: DEMO, words: 'the header should pop' }); assert.match(again, /: Neo-brutalist \(their pick last time\)/); const q = await B.page(link(again)); await q.until(`${R}.querySelectorAll('.look').length`); assert.equal(await q.run(`return ${R}.querySelector('#strength').value`), '60'); await q.close();
});
test('"none of these" goes back to the agent in their words', { skip: !B }, async () => { const p = await open({ page: DEMO, words: 'clean' }); await p.run(`${R}.querySelector('#none').click()`); assert.match(await p.run(`return ${R}.querySelector('#note').placeholder`), /what you pictured/); await p.run(`${R}.querySelector('#note').value = 'like a hospital'; ${R}.querySelector('#none').click()`); assert.match(await say('wait_for_pick'), /like a hospital/); await p.close(); });
test('an agent can bring its own look, and a running dev server works', { skip: !B }, async () => {
  const site = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "script-src 'none'" }); r.end('<body style="background:#fff"><h1>Hello</h1><button style="background:#06c;color:#fff;border:0">Go</button></body>'); }); await new Promise(r => site.listen(0, '127.0.0.1', r));
  const p = await open({ page: `http://localhost:${site.address().port}/a?b=1`, words: 'kawaii', looks: [{ name: 'Kawaii', see: 'Pink and round.', knobs: { accent: 350, round: 24, nonsense: 1 } }] }); await p.run(`${R}.querySelector('#use').click()`); const t = await say('wait_for_pick'); assert.match(t, /"Kawaii"/); assert.match(t, /accent 350/); assert.ok(!/nonsense/.test(t)); await p.close(); site.close();
});
test('no errors on the page', { skip: !B }, () => assert.deepEqual(B.errors, []));
