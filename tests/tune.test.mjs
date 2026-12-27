// Type, colour, shape and movement, each through to the finished code.
import { B, DEMO, R, assert, brief, click, fs, nap, site, test, use } from './panel.mjs';
test('a typeface, a palette and rounder corners end up in the code, and the check agrees', { skip: !B }, async () => {
  const f = site(), { p } = await brief(f, 'warm paper'); await p.run(`[...${R}.querySelectorAll('.head button')].find(b => /Back to the page/.test(b.textContent)).click()`);
  await click(p, '[data-open=type]'); await p.until(`${R}.querySelector('.face.in')`, 15000); const was = await p.run('return getComputedStyle(document.querySelector("h1")).fontFamily'); await click(p, '.face.in'); await nap(500); assert.notEqual(await p.run('return getComputedStyle(document.querySelector("h1")).fontFamily'), was);
  await click(p, '[data-open=colour]'); const before = await p.run('return getComputedStyle(document.body).backgroundColor'); await p.run(`[...${R}.querySelectorAll('.paint')].find(b => b.paint.page.toLowerCase() !== '#ffffff').click()`); await nap(500); assert.notEqual(await p.run('return getComputedStyle(document.body).backgroundColor'), before);
  await click(p, '[data-open=shape]'); await click(p, '[data-n="2:1"]'); await click(p, '[data-n="2:1"]'); const { css, check } = await use(p, f); assert.match(css, /font-family/); assert.match(css, /border-radius/); assert.match(check, /^All \d+ values match/, check); await p.close();
});
test('dark by one button, movement by another, and "As designed" takes both back', { skip: !B }, async () => {
  const f = site(), { p } = await brief(f, 'late'), ground = 'return getComputedStyle(document.body).backgroundColor'; await p.run(`[...${R}.querySelectorAll('.head button')].find(b => /Back to the page/.test(b.textContent)).click()`); const was = await p.run(ground);
  await click(p, '[data-open=shape]'); await click(p, '[data-n="5:3"]'); const dark = (await p.run(ground)).match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) / 765; assert.ok(dark < .3, String(dark)); await click(p, '[data-m=lively]'); assert.match(await p.run(`return getComputedStyle(document.querySelector('.card')).transitionProperty`), /translate/);
  await click(p, '#nonudge'); assert.equal(await p.run(ground), was); await p.close();
});
test('the dock tucks away and comes back, and fits on a phone', { skip: !B }, async () => {
  const { p } = await brief(site(), 'small', 390, 800); await p.run(`[...${R}.querySelectorAll('.head button')].find(b => /Back to the page/.test(b.textContent)).click()`); const box = await p.run(`const r = ${R}.querySelector('.dock').getBoundingClientRect(); return [r.left, r.right, r.bottom]`); assert.ok(box[0] >= 0 && box[1] <= 390.5 && box[2] <= 800.5, String(box));
  await click(p, '#tuck'); assert.equal(await p.run(`return ${R}.querySelector('.dock').hidden`), true); await click(p, '.stub'); assert.equal(await p.run(`return ${R}.querySelector('.dock').hidden`), false); await p.close();
});
test('ideas come up by themselves, one tap wears it, the next takes it off, and it ends up in the code', { skip: !B }, async () => {
  const f = site(), { p } = await brief(f, 'ideas'), now = 'const h = getComputedStyle(document.querySelector("h1")), b = getComputedStyle(document.body); return [h.fontFamily, h.fontSize, b.backgroundColor].join()'; await click(p, '#page'); const was = await p.run(now);
  await click(p, '.dock [data-open=ideas]'); await p.until(`/^Tap one/.test(${R}.querySelector('.pop').lastChild.textContent)`, 20000); assert.ok(await p.run(`return ${R}.querySelectorAll('.ideas .look').length`) >= 3);
  await click(p, '.ideas .look'); await nap(500); assert.notEqual(await p.run(now), was); await click(p, '.ideas .look'); await nap(300); assert.equal(await p.run(now), was);
  await click(p, '.ideas .look'); await nap(500); const { css, check } = await use(p, f); assert.match(css, /font-family/); assert.match(check, /^All \d+ values match/, check); await p.close();
});
test('an idea that would split a word is never shown', { skip: !B }, async () => {
  const f = site(DEMO, h => h.replace(/<h1([^>]*)>[^<]*/, '<h1$1>GREENHOUSE').replace('</head>', '<style>h1{font-size:50px!important;letter-spacing:0;line-height:1!important;width:360px;overflow-wrap:anywhere}@media(max-width:600px){h1{font-size:30px!important}}</style></head>')), { p } = await brief(f, 'words'); await click(p, '#page');
  await click(p, '.dock [data-open=ideas]'); await p.until(`/^(Tap one|None)/.test(${R}.querySelector('.pop').lastChild.textContent)`, 20000); await nap(2500); const lines = await p.run(`return [...${R}.querySelectorAll('.ideas iframe')].map(f => { const h = f.contentDocument.querySelector('h1'); return h.offsetHeight / parseFloat(f.contentWindow.getComputedStyle(h).fontSize); })`); assert.ok(lines.length && lines.every(n => n < 1.6), lines.join()); await p.close();
});
test('one kind of thing set to the pixel, undone, done again, and exact in the finished code and in the copied CSS', { skip: !B }, async () => {
  const f = site(), { p } = await brief(f, 'exact'), size = 'return [...document.querySelectorAll(".card h3")].map(e => getComputedStyle(e).fontSize).join()', put = (k, v) => p.run(`const i = ${R}.querySelector('[data-p=${k}]'); i.value = '${v}'; for (const t of ['input', 'change']) i.dispatchEvent(new Event(t, { bubbles: true })); await new Promise(r => setTimeout(r, 200))`);
  await click(p, '#page'); await click(p, '#edit'); await p.run(`document.querySelector('.card h3').click()`); await nap(300); const was = await p.run(size), n = was.split(',').length; await put('font-size', 31); assert.equal(await p.run(size), Array(n).fill('31px').join());
  await click(p, '#undo_'); assert.equal(await p.run(size), was); await click(p, '#redo_'); assert.equal(await p.run(size), Array(n).fill('31px').join()); await click(p, '[data-a=""]'); assert.equal(await p.run(size), ['31px', ...was.split(',').slice(1)].join()); await click(p, '[data-a="1"]');
  await p.run(`Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } } })`); await click(p, '#use'); await click(p, '#css'); assert.match(await p.run('return window.copied'), /font-size: 31px/); await click(p, '#use');
  const { t, css, check } = await use(p, f); assert.match(css, /font-size: 31px/); assert.match(t, /set some things by hand/); assert.match(check, /^All \d+ values match/, check); await p.close();
});
test('the page shows at three screen sizes, and nothing keeps running when that is closed', { skip: !B }, async () => {
  const { p } = await brief(site(), 'screens'); await click(p, '#page'); await click(p, '[data-open=screens]'); await p.until(`[...${R}.querySelectorAll('.screens iframe')].every(f => f.contentWindow?.__matteSet)`, 15000); const w = await p.run(`return [...${R}.querySelectorAll('.screens iframe')].map(f => f.contentWindow.innerWidth).join()`); assert.equal(w, '1440,820,390');
  await click(p, '#rest'); await click(p, '#rest'); assert.equal(await p.run(`return ${R}.querySelectorAll('.pop iframe').length`), 0); await p.close();
});
test('one press does it all, undo takes it back, and what you do meanwhile wins', { skip: !B }, async () => {
  const { p } = await brief(site(), 'auto'), face = 'return getComputedStyle(document.querySelector("h1")).fontFamily + getComputedStyle(document.body).backgroundColor', said = t => p.until(`${R}.textContent.includes(${JSON.stringify(t)})`, 25000); await click(p, '#page'); const was = await p.run(face);
  await click(p, '#auto'); await said('Press Do it for me again'); await nap(300); assert.notEqual(await p.run(face), was); for (let i = 0; i < 4; i++) await p.run(`${R}.querySelector('#undo_').click()`); await nap(300); assert.equal(await p.run(face), was);
  await click(p, '#auto'); await nap(150); await click(p, '[data-open=type]'); await click(p, '.pop .face'); await said('Stopped, because you changed something'); await nap(300); assert.match(await p.run(face), /Gloock/); await p.close();
});
test('when no look holds up, your page stays the way you had it', { skip: !B }, async () => {
  const f = site(DEMO, h => h.replace('<head>', `<head><script>if (self !== top) Object.defineProperty(window, '__matteVerdict', { get: () => () => ({ bad: ['no'], good: '' }), set() {} })</script>`)), { p } = await brief(f, 'none'), size = 'return getComputedStyle(document.querySelector("h1")).fontFamily'; await click(p, '#page'); await click(p, '[data-open=type]'); await click(p, '.pop .face'); await nap(500); const mine = await p.run(size); assert.match(mine, /Gloock/);
  await click(p, '#auto'); await p.until(`${R}.textContent.includes('Nothing held up')`, 25000); await nap(200); assert.equal(await p.run(size), mine); await p.close();
});
