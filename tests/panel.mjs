// What the browser tests share: a browser, a page of their own to work on, and the way from a pick to finished code.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { test } from 'node:test';
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-test-')); const URL_ = path.join(home, 'url'); for (const n of ['xdg-open', 'open']) fs.writeFileSync(path.join(home, n), '#!/bin/sh\necho "$1" > "$(dirname "$0")/url.new" && mv "$(dirname "$0")/url.new" "$(dirname "$0")/url"\n', { mode: 0o755 });
delete process.env.MATTE_NO_OPEN; Object.assign(process.env, { MATTE_HOME: home, MATTE_WAIT: '9000', MATTE_PORT: '0', MATTE_SITES: process.env.TRY_SITES || '', PATH: home + path.delimiter + process.env.PATH });      // "opening a browser" writes the address down, and the test's own browser goes there
const FONTS = path.join(os.homedir(), '.cache/matte-test-fonts'); fs.mkdirSync(FONTS, { recursive: true }); fs.symlinkSync(FONTS, path.join(home, 'fonts'));      // fetched once, so a slow network can't fail a test
const { answer } = await import('../server.mjs'), { browser, finished } = await import('./browser.mjs');
export { finished }; export const DEMO = new URL('../demo/index.html', import.meta.url).pathname, R = "document.querySelector('#matte-ui').shadowRoot", B = await browser();
test.after(async () => { await B?.close(); fs.rmSync(home, { recursive: true, force: true }); setTimeout(() => process.exit(), 50).unref(); });
export const say = async (name, args = {}) => (await answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result.content[0].text, link = t => /http:[^\s,]+/.exec(t)[0], nap = ms => new Promise(r => setTimeout(r, ms));
/** A copy of a page, so a test can put CSS into it. */
export const site = (from = DEMO, change = x => x) => { const f = path.join(fs.mkdtempSync(path.join(home, 'site-')), 'index.html'); fs.writeFileSync(f, change(fs.readFileSync(from, 'utf8'))); return f; };
/** Asks for designs. The tab opens while the call waits, as it does for a person, so the brief has the page's measurements. */
export async function brief(page, words = 'calm and sure', w = 1440, h = 900) {
  fs.rmSync(URL_, { force: true }); const wall = say('design_brief', { page, words }); for (let i = 0; !fs.existsSync(URL_); i++) { if (i > 100) throw new Error('nothing was opened'); await nap(50); }
  const p = await B.page(fs.readFileSync(URL_, 'utf8').trim(), w, h); await p.until(`${R}.querySelectorAll('.small .look').length`, 15000); const t = await wall; return { p, id: /id: (\S+)/.exec(t)[1], t };
}
export const click = (p, sel) => p.run(`const find = () => ${R}.querySelector(${JSON.stringify(sel)}); let e = find(); if (!e && /data-open/.test(${JSON.stringify(sel)})) { ${R}.querySelector('#rest').click(); e = find(); } if (!e) throw new Error('no ' + ${JSON.stringify(sel)}); e.click(); await new Promise(r => setTimeout(r, 400))`);
/** Use this, what the AI is told, the CSS put into the file, and the check. */
export async function use(p, f, note = '') {
  const told = say('wait_for_pick'); await click(p, '#use'); if (note) await p.run(`${R}.querySelector('#note').value = ${JSON.stringify(note)}`); await click(p, '#go'); const t = await told, css = finished(t), fonts = (/<link[^>]*fonts\.googleapis[^>]*>/.exec(t) || [''])[0];
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</head>', () => `${fonts}<style>${css}</style></head>`)); return { t, css, check: await say('check_page') };
}
export { assert, fs, test };
