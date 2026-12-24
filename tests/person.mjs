// The test from DESIGN.md: a made-up person has a picture in mind, and we see how fast an AI gets there with and without matte.
//   node tests/person.mjs prepare            requests, pages and hidden pictures, once
//   node tests/person.mjs run OUT.json [many at once]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const PICTURES = process.env.PICTURES || process.env.MODEL || 'openai/gpt-6-luna';          // who imagines the pictures: another family than the one that writes the code
const HERE = path.dirname(new URL(import.meta.url).pathname), DATA = path.join(HERE, '../results'), CASES = path.join(DATA, 'person_cases.json'), MODEL = process.env.MODEL || 'openai/gpt-6-luna', EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-person-'));
Object.assign(process.env, { MATTE_HOME: path.join(EMPTY, 'home'), MATTE_NO_OPEN: '1', MATTE_WAIT: '15000' });
let own = 0;                                                                                          // opencode sends its own instructions along, which aren't ours to count
async function ask(prompt, spent, model = MODEL) {
  for (let t = 0; ; t++) {
    const r = await new Promise(ok => { const p = spawn('opencode', ['run', '-m', model, '--agent', 'plan', '--format', 'json', prompt], { cwd: EMPTY, stdio: ['ignore', 'pipe', 'ignore'] }); let o = ''; const stop = setTimeout(() => p.kill(), 180000); p.stdout.on('data', d => o += d); p.on('close', () => { clearTimeout(stop); ok(o); }); });
    const ev = r.split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }), text = ev.filter(e => e.type === 'text').map(e => e.part.text).join('').trim();
    if (text) { const k = ev.filter(e => e.type === 'step_finish').map(e => e.part.tokens), n = k.reduce((s, t) => s + t.input + t.cache.read + t.cache.write + t.output + t.reasoning, 0) - k.length * own; if (spent) spent.push(n); return text; } if (t > 3) throw new Error('the model does not answer: ' + r.slice(0, 300)); await new Promise(r => setTimeout(r, 15000 * (t + 1)));
  }
}
const code = t => { const m = [...t.matchAll(/```(?:css|html|json)?\s*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n'); return (m || t.replace(/^```\w*|```$/g, '')).trim(); }, many = async (list, n, f) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await f(list[k], k); } })); };
const page = n => fs.readFileSync(path.join(DATA, 'pages', n + '.html'), 'utf8'), wear = (html, css) => html.replace('</head>', `<style>\n${css.replace(/<\/?style[^>]*>/g, '')}\n</style></head>`);

async function prepare() {
  const want = { dashboard: 'a dark dashboard of a small web analytics product: side navigation, 4 number cards, a table with 5 rows, a primary and a secondary button', article: 'a light blog article page: site header, title, byline, three paragraphs, a quote, a code box, a newsletter form, three related-post cards' };
  await many(Object.entries(want), 2, async ([n, w]) => { const f = path.join(DATA, 'pages', n + '.html'); if (!fs.existsSync(f)) fs.writeFileSync(f, code(await ask(`Write one complete HTML page: ${w}. All CSS in one <style> in the head, under 70 lines of CSS, normal class names, no JavaScript, no images, no web fonts, real-looking text. Give only the HTML in one code block.`))); });
  const list = JSON.parse(code(await ask('People who are not designers tell an AI how they want their web page to look, in vague everyday words, like "make it feel more expensive". Write 30 such requests as a JSON list of strings. They must be about the look only (not about content or features), all different from each other, 3 to 12 words, the way people really type. Use a wide range of feelings, materials, moods, places and comparisons. Give only the JSON in one code block.')).replace(/^[^[]*/, '')).slice(0, 30), names = ['shop', 'dashboard', 'article'], cases = list.map((words, i) => ({ words, page: names[i % 3] }));
  await many(cases, 6, async c => { c.picture = code(await ask(`You are a person who has no design training, but you have a clear picture in your head of how your web page should look. You would tell an AI: "${c.words}"\n\nThis is your page now:\n\`\`\`html\n${page(c.page)}\n\`\`\`\nWrite the CSS that would make the page look exactly like the picture in your head. It's added after the page's own CSS. Only the look: colours, shadows, corners, borders, spacing, type. Don't hide, move or add content. Give only the CSS in one code block.`, null, PICTURES)); console.log(c.page, c.words); });
  fs.writeFileSync(CASES, JSON.stringify(cases, null, 1));
}

// ---------- how far is one page from another, by eye ----------
const LOOKAT = `const m = window.__matteDebug; const all = [document.body, ...document.querySelectorAll('body *')].filter(e => !e.closest('#matte-ui,script,style')); return all.map(e => m.eye(e));`;
export function apart(a, b) {                                                                         // 0 = same, 1 = as different as it gets, for each thing a person would notice
  const lab = c => { const h = c.h * Math.PI / 180; return [c.l, c.c * Math.cos(h), c.c * Math.sin(h)]; }, col = (x, y) => Math.min(1, Math.hypot(...lab(x).map((v, i) => v - lab(y)[i])) / .35), rel = (x, y, most) => Math.min(1, Math.abs(x - y) / most);
  return { back: col(a.back, b.back), ink: a.ink && b.ink ? col(a.ink, b.ink) : 0, shadow: rel(a.shadow, b.shadow, 24), round: rel(a.round, b.round, 16), line: rel(a.line, b.line, 3), room: rel(a.room, b.room, 24), size: a.ink ? rel(Math.log(a.size), Math.log(b.size), .4) : 0, weight: a.ink ? rel(a.weight, b.weight, 300) : 0, font: a.ink && a.font !== b.font ? 1 : 0, shine: a.shine !== b.shine ? 1 : 0 };
}
const total = (A, B) => A.reduce((s, a, i) => { const d = B[i] ? Object.values(apart(a, B[i])).reduce((x, y) => x + y, 0) : 0; return s + d * a.heavy; }, 0);

// nobody sees which of two pages is closer to the decimal: what the person thinks they see is off by about a tenth, the same way every time
const eyes = seed => { let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) + .5) / 2 ** 32; return v => v * (1 + .1 * Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r())); };

async function run(out, n) {
  const { answer, about } = await import('../server.mjs'), { browser } = await import('./browser.mjs'), B = await browser(), cases = JSON.parse(fs.readFileSync(CASES)), done = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : []; { const s = []; await ask('Reply with just: ok', s); own = s[0] - 12; }
  const tool = async (name, args) => (await answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result.content[0].text, S = `document.querySelector('#matte-ui').shadowRoot`;
  await many(cases.filter(c => !done.some(d => d.words === c.words)), n, async (c, i) => { try {
    const dir = fs.mkdtempSync(path.join(EMPTY, 'case-')), f = path.join(dir, 'index.html'), html = page(c.page); fs.writeFileSync(f, html);
    const see = async (file, act = '') => { const t = await tool('show_looks', { page: file, words: 'nothing', looks: [{ name: 'x', see: 'x', knobs: {} }] }), p = await B.page(/http:\S+/.exec(t)[0]); await p.until(`${S}.querySelectorAll('.look').length`); const r = await p.run(`window.__matteDebug.off();${act}${LOOKAT}`); await p.close(); return r; }, look = async css => { const g = path.join(dir, `p${Math.random().toString(36).slice(2)}.html`); fs.writeFileSync(g, wear(html, css)); return see(g); };
    const was = await see(f), goal = await look(c.picture), whole = total(was, goal), far = v => +(total(v, goal) / whole).toFixed(4), r = { words: c.words, page: c.page, without: [], tokens: { without: [], with: [] } };
    // without matte: up to 4 rounds, each with one sentence from the person
    let css = '', said = '';
    for (let k = 0; k < 4; k++) {
      css = code(await ask(`You are a coding agent. This is the user's web page:\n\`\`\`html\n${html}\n\`\`\`\nThe user asked for this look: "${c.words}"\n${css ? `You wrote this CSS, which is added after the page's own CSS:\n\`\`\`css\n${css}\n\`\`\`\nThe user looked at the result and said: "${said}"\nWrite the full new CSS.` : `Write the CSS that gives the page that look. It's added after the page's own CSS.`} Don't change the content. Give only the CSS in one code block.`, r.tokens.without)); r.without.push(far(await look(css))); if (k === 3) break;
      said = (await ask(`You are a person who has no design training. You asked an AI to change the look of your web page: "${c.words}". In your head it looks like this CSS makes it look:\n\`\`\`css\n${c.picture}\n\`\`\`\nThe AI made it look like this instead:\n\`\`\`css\n${css}\n\`\`\`\nThe page has this HTML:\n\`\`\`html\n${html.replace(/<style>[\s\S]*?<\/style>/, '')}\n\`\`\`\nSay in one or two everyday sentences what still looks different from your picture, the most visible things first. You can't see code and you don't know any numbers, colour codes or design words. Give only what you say.`, null, PICTURES)).replace(/"/g, "'").slice(0, 500);
    }
    // with matte: the agent brings four looks, the person takes the closest (shape of one, colours of one, one of three strengths), then the agent writes it once
    const asked = await ask(`You are a coding agent. This is the user's web page (${f}):\n\`\`\`html\n${html}\n\`\`\`\nThe user asked for this look: "${c.words}"\nYou use this tool:\n${JSON.stringify(about('show_looks'))}\n\nAnswer only with the JSON arguments for the call, in one code block.`, r.tokens.with), args = JSON.parse(code(asked)); r.looks = args.looks;
    const t = await tool('show_looks', { ...args, page: f, words: c.words, from: [] }); if (!/^id:/.test(t)) throw new Error(t);
    const id = /^id: (\w+)/.exec(t)[1], p = await B.page(/http:\S+/.exec(t)[0]); await p.until(`${S}.querySelectorAll('.look').length`); const looks = await p.run('return window.__matte.looks.map(l => l.name)'); r.shown = [];
    const set = (l, k, s) => `${S}.querySelectorAll('.look')[${l}].click(); ${S}.querySelectorAll('[data-c]')[${k}].click(); { const s = ${S}.querySelector('#strength'); s.value = ${s}; s.dispatchEvent(new Event('input')); }`;
    for (let l = 0; l < looks.length; l++) for (let k = 0; k < looks.length; k++) for (const s of [60, 100, 140]) { const v = await p.run(`${set(l, k, s)} window.__matteDebug.settle(); ${LOOKAT}`); r.shown.push({ look: looks[l] + (k === l ? '' : ' / ' + looks[k]), l, k, s, far: far(v) }); }
    const eye = eyes(c.words); for (const x of r.shown) x.seems = eye(x.far); const best = r.shown.reduce((a, b) => b.seems < a.seems ? b : a); r.pick = best; await p.run(set(best.l, best.k, best.s));
    // then the person nudges the controls once, from top to bottom, and leaves each where it looks most like the picture
    const turn = (id, v) => `{ const e = ${S}.querySelector('#${id}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('${/font|text/.test(id) ? 'change' : 'input'}')); }`; let now = best.far; r.nudged = {};
    for (const [id, stops] of [['space', [70, 85, 115, 130, 150, 175]], ['round', [0, 4, 8, 14, 20, 28]], ['size', [80, 90, 110, 125, 145]], ['weight', [-300, -200, -100, 100, 200]], ['font', ['sans', 'serif', 'mono', 'round', 'grotesk']], ['text', ['sans', 'serif', 'mono', 'round', 'grotesk']], ['chroma', [40, 70, 130]]]) {
      const before = await p.run(`return ${S}.querySelector('#${id}').value`); let top = [now, before], seems = eye(now) * .95; for (const v of stops) { const f2 = far(await p.run(`${turn(id, v)} window.__matteDebug.settle(); ${LOOKAT}`)); const e = eye(f2); if (e < seems) { top = [f2, v]; seems = e; } }
      if (top[1] === before && !r.nudged[id]) await p.run(id === 'font' || id === 'text' ? turn(id, before) : `${turn(id, before)}`); else { await p.run(turn(id, top[1])); r.nudged[id] = top[1]; now = top[0]; }
    }
    r.after = now; await p.run(`${S}.querySelector('#use').click()`); const told = await tool('wait_for_pick', { id }); r.told = told;
    let mine = code(await ask(`You are a coding agent. This is the user's web page:\n\`\`\`html\n${html}\n\`\`\`\nThe user asked for this look: "${c.words}"\nThen they picked a look, and the tool says:\n${told}\n\nIf that CSS can go in as it is, answer only COPY and the file is added after the page's own CSS. Otherwise write the CSS yourself, in one code block.`, r.tokens.with)); r.copied = /^COPY\W*$/.test(mine.trim()); if (r.copied) mine = /```css\n([\s\S]*?)```/.exec(told)[1]; r.with = far(await look(mine)); await p.close();
    done.push(r); fs.writeFileSync(out, JSON.stringify(done, null, 1)); console.log(c.words.slice(0, 50).padEnd(50), 'without', r.without.join(' '), '| shown', best.look.slice(0, 40), best.s, best.far, 'nudged', r.after, 'first', Math.min(...r.shown.filter(x => x.l === x.k && x.s === 100).map(x => x.far)), '| with', r.with, '| tokens', r.tokens.without.reduce((a, b) => a + b, 0), r.tokens.with.reduce((a, b) => a + b, 0));
  } catch (e) { console.log('FAILED', c.words, String(e.message).slice(0, 200)); } });
  await B.close(); const ok = done.filter(r => r.with <= r.without.at(-1)).length, sum = k => done.reduce((s, r) => s + r.tokens[k].reduce((a, b) => a + b, 0), 0); console.log(`${ok} of ${done.length} at least as close as after four rounds, first round beaten in ${done.filter(r => r.with <= r.without[0]).length}. Tokens ${sum('with')} against ${sum('without')}, ${(100 * sum('with') / sum('without')).toFixed(0)}%.`); if (B.errors.length) console.log('page errors', B.errors.slice(0, 3));
}
const [what, out, n = 3] = process.argv.slice(2); what === 'prepare' ? await prepare() : what === 'run' ? await run(out, +n) : console.log('prepare, or run OUT.json'); fs.rmSync(EMPTY, { recursive: true, force: true }); process.exit(0);
