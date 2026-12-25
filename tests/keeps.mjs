// Rules 3 and 4 from DESIGN.md, no model needed: does it bring your look back for the same word, and does check_page find a wrong value and stay quiet otherwise?
//   node tests/keeps.mjs [how many]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname), PAGES = process.env.PAGES || path.join(HERE, '../results', process.env.EXAM ? 'exam_pages' : 'pages'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-keeps-')); Object.assign(process.env, { MATTE_HOME: path.join(tmp, 'home'), MATTE_NO_OPEN: '1', MATTE_WAIT: '15000' });
const { answer } = await import('../server.mjs'), M = await import('../looks.mjs'), { browser, finished } = await import('./browser.mjs'), B = await browser(), N = +process.argv[2] || 60, S = `document.querySelector('#matte-ui').shadowRoot`;
const say = async (name, args) => (await answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result.content[0].text; let seed = process.env.EXAM ? 2027 : 11; const r = n => (seed = (seed * 1664525 + 1013904223) >>> 0) % 65521 % n;
const pages = fs.readdirSync(PAGES), html = n => fs.readFileSync(path.join(PAGES, n), 'utf8'), put = (h, css) => h.replace('</head>', `<style>\n${css}\n</style></head>`), words = Object.keys(M.WORDS), show = async (f, w) => { const t = await say('show_looks', { page: f, words: w }), p = await B.page(/http:\S+/.exec(t)[0]); await p.until(`${S}?.querySelectorAll('.look').length`); return { p, id: /^id: (\w+)/.exec(t)[1] }; };
/** One value changed so that a person would see it. */
function spoil(css) {
  const spots = [...css.matchAll(/(background-color|color|border-color|border-radius|font-size|font-weight|padding|--[\w-]+): ([^;}]+)/g)], m = spots[r(spots.length)], v = m[2].trim(); let bad;
  if (/^#[0-9a-f]{6}$/i.test(v)) { const c = M.toLch(M.parse2(v)); bad = M.css(M.toRgb({ ...c, l: c.l > .5 ? c.l - .12 : c.l + .12 })); } else if (m[1] === 'font-weight') bad = +v > 500 ? '300' : '800'; else { const n = parseFloat(v); if (!/px/.test(v)) return spoil(css); bad = v.replace(/[\d.]+px/, `${n + 6}px`); }
  return { css: css.slice(0, m.index) + `${m[1]}: ${bad}` + css.slice(m.index + m[0].length), what: `${m[1]} ${v} -> ${bad}` };
}
let quiet = 0, found = 0, first = 0, n = 0; const missed = [], loud = [], t0 = Date.now(); const used = new Set();
for (; n < N; n++) {
  let w; do w = words[r(words.length)]; while (used.has(w)); used.add(w); const at = r(pages.length), f = path.join(tmp, `p${n}.html`), g = path.join(tmp, `q${n}.html`), one = html(pages[at]); fs.writeFileSync(f, one); fs.writeFileSync(g, html(pages[(at + 1) % pages.length]));
  const { p, id } = await show(f, `make it ${w}`), k = r(4); await p.run(`${S}.querySelectorAll('.look')[${k}].click(); { const s = ${S}.querySelector('#strength'); s.value = ${[60, 100, 140][r(3)]}; s.dispatchEvent(new Event('input')); } ${n % 3 ? `${S}.querySelector('[name=ground][value=${n % 3 > 1 ? 'dark' : 'light'}]').click();` : ''}`); const name = await p.run(`return window.__matte.looks[${k}].name`); await p.run(`${S}.querySelector('#use').click()`);
  const css = finished(await say('wait_for_pick', { id })); fs.writeFileSync(f, put(one, css)); const good = await say('check_page', { id }); /^All \d+ values/.test(good) ? quiet++ : loud.push([w, name, pages[at], good.split('\n')[1]]);
  const bad = spoil(css); fs.writeFileSync(f, put(one, bad.css)); const c = await say('check_page', { id }); /don't:/.test(c) && c !== good ? found++ : missed.push([w, name, pages[at], bad.what]); await p.close();
  const q = await show(g, `can this be more ${w}`); (await q.p.run('return window.__matte.looks[0].name')) === name ? first++ : missed.push([w, name, 'not first']); await q.p.close();
}
const pc = x => `${x} of ${n} (${(100 * x / n).toFixed(0)}%)`; console.log(`3 their look comes first on another page: ${pc(first)}, needs 80%\n4 quiet on a right page: ${pc(quiet)}, needs 95%\n4 finds the wrong value: ${pc(found)}, needs 95%\n${((Date.now() - t0) / 1000).toFixed(0)} s`); for (const x of loud) console.log('LOUD', x.join(' | ').slice(0, 220)); for (const x of missed) console.log('MISSED', x.join(' | ')); if (B.errors.length) console.log(B.errors.slice(0, 3));
await B.close(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0);
