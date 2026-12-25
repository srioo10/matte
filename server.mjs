#!/usr/bin/env node
// matte: an MCP server that turns "make it matte" into exact design values by letting you pick on your own page. No packages needed.
import http from 'node:http'; import https from 'node:https'; import net from 'node:net'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { randomBytes, timingSafeEqual } from 'node:crypto'; import { spawn } from 'node:child_process'; import { createInterface } from 'node:readline'; import { fileURLToPath } from 'node:url';
import { borrow, sources } from './borrow.mjs'; import { LOOKS, KNOBS, NOTHING, meaning, others, telling, parse, parse2 } from './looks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), KEPT = path.join(process.env.MATTE_HOME || path.join(os.homedir(), '.local/share/matte'), 'words.json');
const learned = () => { try { return JSON.parse(fs.readFileSync(KEPT, 'utf8')); } catch { return {}; } };
/** Remembers what these words meant to you: which look, how strong, and what you set by hand. */
function learn(words, pick, look) {
  const all = learned(); all.words ||= {}; all.looks ||= {}; if (!LOOKS[pick.look] && look) { pick.look = 'my-' + look.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); all.looks[pick.look] = { name: look.name, terms: look.terms || look.see, see: look.see, k: look.k }; }      // a look the agent made up is kept too
  for (const w of words) { const e = all.words[w] ||= { looks: {} }; e.looks[pick.look] = (e.looks[pick.look] || 0) + 1; for (const o of Object.keys(e.looks)) if (o !== pick.look) e.looks[o] = Math.max(0, e.looks[o] - .5); (e.set ||= {})[pick.look] = { strength: pick.strength, tuned: pick.tuned }; }
  fs.mkdirSync(path.dirname(KEPT), { recursive: true }); fs.writeFileSync(KEPT + '.new', JSON.stringify(all, null, 1)); fs.renameSync(KEPT + '.new', KEPT);
}

// ---------- the page, with the picker added ----------
const sessions = new Map(), LOCAL = /^(localhost|127(\.\d+){3}|\[?::1\]?|0\.0\.0\.0|[\w-]+\.localhost)$/, TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff' };
const script = () => ['looks.mjs', 'overlay.js'].map(f => fs.readFileSync(path.join(HERE, f), 'utf8').replace(/^export /gm, '')).join('\n');
function add(s, html) {
  const cfg = { token: s.token, words: s.words, looks: s.looks, picked: !!s.pick && !s.check, check: s.check }, put = `<script>window.__matte=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script><script type="module" src="/__matte/on.js"></script>`;
  return /<\/body>(?![\s\S]*<\/body>)/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => put + '</body>') : html + put;
}
const same = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function own(s, req, res) {
  const url = req.url.split('?')[0].slice(9), json = (o, code = 200) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (url === 'on.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); return res.end(script()); }
  if (!same(req.headers['x-matte'], s.token)) return json({ error: 'no' }, 403);
  if (url === 'next') { if (s.check) return json({ reload: true, page: s.pick.page }); s.tab = { at: Date.now(), json }; const t = setTimeout(() => json({}), 25000); s.tab.json = o => { clearTimeout(t); s.tab = null; json(o); }; res.on('close', () => { clearTimeout(t); if (s.tab?.json && !res.writableEnded) s.tab = null; }); return; }
  let body = ''; req.on('data', d => { body += d; if (body.length > 4e6) req.destroy(); }); req.on('end', () => {
    let o; try { o = JSON.parse(body); } catch { return json({ error: 'not json' }, 400); }
    if (url === 'pick') { s.pick = o; if (!o.none) learn(s.said, o, { ...(s.looks.find(l => l.id === o.look) || { name: o.name, see: o.name, terms: o.look.split('+').map(i => s.looks.find(l => l.id === i)?.terms).filter(Boolean).join(', with the colours of: '), }), k: o.like ? { ...o.like, ...o.k } : o.k }); s.wake.splice(0).forEach(f => f()); return json({ ok: true }); } if (url === 'measured') { s.measured = o; s.check = null; s.wake.splice(0).forEach(f => f()); return json({ ok: true }); } json({ error: 'what?' }, 404);
  });
}
function file(s, req, res) {
  const want = path.join(s.root, decodeURIComponent(req.url.split('?')[0])); let real; try { real = fs.realpathSync(want); if (fs.statSync(real).isDirectory()) real = fs.realpathSync(path.join(real, 'index.html')); } catch { res.writeHead(404); return res.end('not found'); }
  if (path.relative(s.root, real).startsWith('..')) { res.writeHead(403); return res.end('outside the folder'); } const type = TYPES[path.extname(real).slice(1).toLowerCase()] || 'application/octet-stream', html = type === 'text/html'; res.writeHead(200, { 'content-type': type + (html ? '; charset=utf-8' : ''), 'cache-control': 'no-store' }); res.end(html ? add(s, fs.readFileSync(real, 'utf8')) : fs.readFileSync(real));
}
function pass(s, req, res) {
  const headers = { ...req.headers, host: s.to.host, 'accept-encoding': 'identity' }; if (headers.origin) headers.origin = s.to.origin; if (headers.referer) headers.referer = headers.referer.replace(/^https?:\/\/[^/]+/, s.to.origin); delete headers['if-none-match']; delete headers['if-modified-since'];
  const up = (s.to.protocol === 'https:' ? https : http).request(s.to.origin + req.url, { method: req.method, headers, rejectUnauthorized: false }, r => {
    const h = { ...r.headers }; if (h.location) h.location = h.location.replace(s.to.origin, ''); for (const k of ['content-security-policy', 'content-security-policy-report-only', 'x-frame-options', 'cross-origin-opener-policy', 'cross-origin-embedder-policy']) delete h[k];
    if (!/text\/html/.test(h['content-type'] || '')) { res.writeHead(r.statusCode, h); return r.pipe(res); } const parts = []; r.on('data', d => parts.push(d)); r.on('end', () => { delete h['content-length']; delete h['transfer-encoding']; h['cache-control'] = 'no-store'; res.writeHead(r.statusCode, h); res.end(add(s, Buffer.concat(parts).toString('utf8'))); });
  });
  up.on('error', e => { if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' }); res.end(`Your page at ${s.to.origin} doesn't answer (${e.code || e.message}). Is the dev server running?`); }); req.pipe(up);
}
async function open(page, words, looks, said) {
  const s = { id: randomBytes(4).toString('hex'), token: randomBytes(18).toString('hex'), words, said, looks, wake: [], pick: null }; let start = '/';
  if (/^https?:/.test(page)) { s.to = new URL(page); if (!LOCAL.test(s.to.hostname)) throw new Error('matte only opens pages from this computer (localhost or a file). Start the project here and pass that address.'); start = s.to.pathname + s.to.search; }
  else { const f = fs.realpathSync(page.replace(/^file:\/\//, '').replace(/^~/, os.homedir())); const dir = fs.statSync(f).isDirectory(); s.root = dir ? f : path.dirname(f); start = dir ? '/' : '/' + encodeURIComponent(path.basename(f)); }
  const good = req => new RegExp(`^(127\\.0\\.0\\.1|localhost):${s.port}$`).test(req.headers.host || '');          // a web page elsewhere can't reach this through its own name
  const server = http.createServer((req, res) => { if (!good(req)) { res.writeHead(403); return res.end(); } req.url.startsWith('/__matte/') ? own(s, req, res) : s.root ? file(s, req, res) : pass(s, req, res); });
  server.on('upgrade', (req, sock, head) => {                                                         // hot reload keeps working
    if (!s.to || !good(req)) return sock.destroy(); const up = net.connect(+s.to.port || 80, s.to.hostname.replace(/[[\]]/g, ''), () => { up.write(`${req.method} ${req.url} HTTP/1.1\r\n` + Object.entries({ ...req.headers, host: s.to.host, ...(req.headers.origin ? { origin: s.to.origin } : {}) }).map(([k, v]) => `${k}: ${v}`).join('\r\n') + '\r\n\r\n'); up.write(head); sock.pipe(up).pipe(sock); }); up.on('error', () => sock.destroy()); sock.on('error', () => up.destroy());
  });
  await new Promise((ok, no) => server.on('error', no).listen(0, '127.0.0.1', ok)); server.unref(); s.server = server; s.port = server.address().port; s.url = `http://127.0.0.1:${s.port}${start}`; sessions.set(s.id, s); for (const [id, old] of sessions) if (sessions.size > 40) { old.server.close(); old.server.closeAllConnections(); sessions.delete(id); } else break; return s;
}

// ---------- the tools ----------
/** Only styles, and nothing that fetches from somewhere else. */
const tidy = css => String(css).slice(0, 60000).replace(/^\s*<style[^>]*>/i, '').split('</')[0].replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)\s*(?:https?:)?\/\/[^)]*\)/gi, 'none').trim();
/** An AI writes "-0.03em" or "large" where a number or one of the choices belongs. What can be read is used, the rest is left out, so the page never sees it. */
const usual = knobs => Object.fromEntries(Object.entries(knobs || {}).filter(([k]) => Object.hasOwn(NOTHING, k)).map(([k, v]) => [k, k === 'shadow' ? ['soft', 'hard', 'glow', 'clay', 'none', 'keep'].find(x => x === String(v).toLowerCase()) : ['page', 'card', 'ink', 'main', 'font', 'text'].includes(k) ? (typeof v === 'string' ? v : undefined) : Number.isFinite(parseFloat(v)) ? parseFloat(v) : undefined]).filter(([, v]) => v !== undefined));
const lookText = id => `${id}: ${LOOKS[id].name}. ${LOOKS[id].terms}.`, wait = (s, done, ms) => done() ? Promise.resolve(true) : new Promise(ok => { const t = setTimeout(() => ok(done()), ms); s.wake.push(() => { clearTimeout(t); ok(done()); }); });
const get = id => { const s = sessions.get(id) || [...sessions.values()].at(-1); if (!s) throw new Error('Nothing is open. Call show_looks first.'); return s; };
function told(s) {
  const p = s.pick; if (p.none) return `None of the looks was right. They pictured: "${p.note}"\nCall show_looks again with words closer to that, or with your own looks in \`looks\`.`;
  const need = p.rules.map(r => ({ ...r, change: r.change.filter(c => !c.inherited) })).filter(r => r.change.length), shown = need.slice(0, 40), k = Object.entries(p.knobs).filter(([n, v]) => n in NOTHING && v !== NOTHING[n]).map(([n, v]) => `${n} ${typeof v === 'number' ? +v.toFixed(2) : v}`).join(', ');
  const css = [...(p.css ? [p.css] : []), ...sheet(p, shown)].join('\n'), put = path.join(path.dirname(KEPT), 'picks', `${s.id}.css`); fs.mkdirSync(path.dirname(put), { recursive: true }); fs.writeFileSync(put, css + '\n');
  // The AI gets no CSS to look at: with a piece of it, it thought about the rest of the file for longer than the answer took
  return [`They picked "${p.name}" at ${Math.round(p.strength * 100)}% for "${s.words}"${p.scope ? `, only for ${p.scope}` : ''}.`, k && `${p.css ? 'Then they set' : 'Knobs'}: ${k}`, '', `The finished CSS is in ${put}\nIt's final, so don't read or check it. Copy the file into the project's own styles with a command, as it is.`,
    p.note && `They also said: "${p.note}"\nChange that with 1 to 5 short rules after the copied CSS, on the page's own selectors, and leave the rest as they picked it. A first try is enough, they will see it and can say more.`, need.length > shown.length ? `${need.length - shown.length} smaller rules that follow the same pattern aren't in the file.` : '', '', `Then call check_page with id "${s.id}".`].filter(x => x !== false && x != null && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
}
/** The pick as CSS, as short as it gets: the page's own variables first, then what they don't cover, and rules that say the same together. */
function sheet(p, rules) {
  const vars = p.vars || [], covered = c => /color/.test(c.p) && vars.some(v => v.to === c.to && near(c.from, v.from)), by = new Map(), out = []; if (vars.length) out.push(`${vars[0].on} { ${vars.map(v => `${v.name}: ${v.to}`).join('; ')} }`);
  for (const r of rules) { const body = r.change.filter(c => !covered(c)).map(c => `${c.p}: ${short(c.to)}${c.must ? ' !important' : ''}`).join('; '); if (body) by.set(body, [...new Set([...(by.get(body) || []), r.sel])]); }
  const uses = new Map(); for (const body of by.keys()) for (const [, f] of body.matchAll(/font-family: ([^;!]+?)(?= !|;|$)/g)) uses.set(f, (uses.get(f) || 0) + 1);          // a typeface is a long list, so one that comes back gets a name
  const named = [...uses].filter(([, n]) => n > 1).map(([f], i) => [f, `--look-font${i ? '-' + (i + 1) : ''}`]); if (named.length) out.unshift(`:root { ${named.map(([f, n]) => `${n}: ${f}`).join('; ')} }`);
  for (const [body, sels] of by) out.push(`${sels.join(', ')} { ${named.reduce((b, [f, n]) => b.replaceAll(`font-family: ${f}`, `font-family: var(${n})`), body)} }`); return out;
}
const near = (a, b) => { const [x, y] = [a, b].map(v => v[0] === '#' ? parse2(v) : parse(v)); return x && y && Math.abs(x.r - y.r) + Math.abs(x.g - y.g) + Math.abs(x.b - y.b) < 2; };
const short = v => v.startsWith('url(') ? v : v.length > 150 ? v.slice(0, 147) + '...' : v;
const TOOLS = {
  show_looks: ['Use this when someone asks for a look in words that can mean different things, like "matte", "premium" or "make it pop", before you write any CSS. It puts 6 meanings on their own running page, so they pick what they pictured instead of correcting your guess. Then call wait_for_pick. Bring 3 `looks` of your own, matte adds 3 from its list: read the page first, think of what these words make people picture (a place, a material, a brand, a time), and make the 3 clearly different from each other in colour, type and shape. The first is the one most people would picture. Give each as short `css` written for that page, under 25 rules, or as `knobs`. Add `from` when they name a site, a template or a design file. Without either, matte uses its own list.',
    { page: { type: 'string', description: 'The page on this computer: http://localhost:3000/pricing, or the path of an HTML file or a folder' }, words: { type: 'string', description: 'What they said, in their own words' }, like: { type: 'array', items: { type: 'string' }, description: 'Only when matte asks for it: ids from its own list' },
      looks: { type: 'array', maxItems: 3, description: `Your own looks. Knobs: ${Object.entries(KNOBS).map(([k, v]) => `${k} (${v})`).join('; ')}`, items: { type: 'object', properties: { name: { type: 'string' }, see: { type: 'string', description: 'What they will see, in one plain sentence' }, css: { type: 'string', description: 'The CSS for this look on this page, added after its own CSS. Change its variables where it has them' }, knobs: { type: 'object', description: 'Instead of css, or on top of it' } }, required: ['name', 'see'] } },
      from: { type: 'array', items: { type: 'string' }, description: 'Optional: up to 3 places to take the feel from (colours, corners, shadows, type, not the layout or the content): a website address, or the path of a template, a DESIGN.md, a skill or a style sheet. find_templates lists the ones on this computer' } }, ['page', 'words'],
    async ({ page, words, like = [], looks = [], from = [] }) => {
      const known = learned(), all = { ...LOOKS, ...known.looks }, m = meaning(words, known), mine = looks.slice(0, 4).map((l, i) => ({ id: `own${i}`, name: String(l.name).slice(0, 60), see: String(l.see).slice(0, 160), k: usual(l.knobs), ...(l.css ? { css: tidy(l.css) } : {}) })), ids = [...new Set([...like.filter(id => LOOKS[id]), ...m.looks])]; if (mine.length) ids.push(...others(m, ids));      // the AI's own guesses come with some of matte's, which cost nothing and are often the closer ones
      const lent = await Promise.all(from.slice(0, 3).map(f => borrow(String(f)).catch(e => ({ error: `${f}: ${e.message}` })))), bad = lent.filter(l => l.error).map(l => l.error); lent.filter(l => !l.error).forEach((l, i) => mine.unshift({ id: `lent${i}`, name: l.name, see: l.see, terms: l.terms, k: l.k }));
      if (!ids.length && !mine.length) return bad.length ? `Couldn't take a look from ${bad.join('; ')}` : `"${words}" isn't in matte's dictionary, so you choose. Call show_looks again with \`like\` set to 4 of these that differ from each other, or with your own \`looks\`:\n${Object.keys(LOOKS).map(lookText).join('\n')}`;
      const old = ids.filter(id => m.words.some(w => known.words?.[w]?.looks[id] > 0)).slice(0, 1), list = [...ids.filter(id => old.includes(id)), ...mine.map(l => l.id), ...ids.filter(id => !old.includes(id))].map(id => mine.find(l => l.id === id) || (id => { const set = m.words.map(w => known.words?.[w]?.looks[id] > 0 && known.words[w].set?.[id]).find(Boolean); return { id, ...all[id], ...(set ? { before: true, strength: set.strength, tuned: set.tuned } : {}) }; })(id)).slice(0, looks.length ? 6 : 4), s = await open(page, words, list, m.words.length ? m.words : telling(words));
      if (!process.env.MATTE_NO_OPEN) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [s.url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
      return `id: ${s.id}\nTheir page is open at ${s.url} with ${list.length} looks on it: ${list.map(l => l.name + (l.before ? ' (their pick last time)' : '')).join(', ')}.\nGive them that link and say they can pick one there. Then call wait_for_pick. Don't write any CSS yet.${bad.length ? `\nCouldn't take a look from ${bad.join('; ')}` : ''}`; }],
  find_templates: ['Lists the templates, design skills and DESIGN.md files on this computer whose look can be borrowed with show_looks `from`.', { project: { type: 'string', description: 'Optional: the project folder' } }, [], async ({ project }) => { const s = sources(project ? path.resolve(project) : process.cwd()); return s.length ? s.map(x => `${x.path}\n  ${x.see}`).join('\n') : 'None found. Use a website address instead, or make your own looks.'; }],
  wait_for_pick: ['Waits until they have picked a look and gives you the exact values. If they are still looking, call it again.', { id: { type: 'string' } }, [], async ({ id }) => { const s = get(id); return await wait(s, () => s.pick, +process.env.MATTE_WAIT || 50000) ? told(s) : 'Still choosing. Call wait_for_pick again.'; }],
  check_page: ['After you have written the code for the picked look, this measures the real page and lists what differs from the pick. Fix those and check again.', { id: { type: 'string' } }, [], async ({ id }) => {
    const s = get(id); if (!s.pick || s.pick.none) return 'No look has been picked yet.'; s.measured = null; s.check = s.pick.full || s.pick.rules; s.tab?.json({ reload: true, page: s.pick.page });
    if (!await wait(s, () => s.measured, +process.env.MATTE_WAIT || 20000)) return `The page isn't open any more. Ask them to open ${s.url} once, then call check_page again.`;
    const { good, off } = s.measured, said = s.pick.note && off.length ? `\nThey also said: "${s.pick.note}". What you changed for that is meant to differ, so leave it. Fix the others.` : ''; return off.length ? `${good} values match, ${off.length} don't:\n${off.slice(0, 40).map(o => `${o.sel} ${o.p}: should be ${short(o.want)}, is ${short(o.got)}`).join('\n')}${said}` : `All ${good} values match what they picked.`; }],
  design_words: ['Translates a vague look into design words without opening a page. Use show_looks if there is a page to show.', { words: { type: 'string' } }, ['words'], async ({ words }) => { const known = learned(), all = { ...LOOKS, ...known.looks }, m = meaning(words, known); return m.looks.length ? `"${words}" can mean:\n${m.looks.map(id => `- ${all[id].name}: ${all[id].terms}. ${all[id].see}${m.words.some(w => known.words?.[w]?.looks[id] > 0) ? ' (their pick before)' : ''}`).join('\n')}\nAsk which one, or show them with show_looks.` : `Not in the dictionary. Looks there are:\n${Object.keys(LOOKS).map(lookText).join('\n')}`; }],
};

// ---------- MCP over stdin and stdout, the 2026-07-28 way and the older one with a handshake ----------
const NEW = '2026-07-28', OLD = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], INFO = { name: 'matte', version: '0.1.0' };
export const about = name => ({ name, description: TOOLS[name][0], inputSchema: { type: 'object', properties: TOOLS[name][1], required: TOOLS[name][2] } });
export async function answer(m) {
  const p = m.params || {}, asked = p._meta?.['io.modelcontextprotocol/protocolVersion'], modern = asked != null, done = r => ({ jsonrpc: '2.0', id: m.id, result: modern ? { resultType: 'complete', ...r } : r }), fail = (code, message, data) => ({ jsonrpc: '2.0', id: m.id, error: { code, message, ...(data ? { data } : {}) } });
  if (m.id === undefined) return; if (modern && asked !== NEW) return fail(-32022, 'Unsupported protocol version', { supported: [NEW], requested: asked });
  if (m.method === 'server/discover') return done({ supportedVersions: [NEW], capabilities: { tools: {} }, _meta: { 'io.modelcontextprotocol/serverInfo': INFO }, ttlMs: 3600000, cacheScope: 'public' });
  if (m.method === 'initialize') return done({ protocolVersion: OLD.includes(p.protocolVersion) ? p.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: INFO, instructions: 'When someone describes a look in words that can mean different things, call show_looks before writing CSS.' });
  if (m.method === 'ping') return done({}); if (m.method === 'tools/list') return done({ tools: Object.entries(TOOLS).map(([name, [description, properties, required]]) => ({ name, description, inputSchema: { type: 'object', properties, required } })), ...(modern ? { ttlMs: 3600000, cacheScope: 'public' } : {}) });
  if (m.method !== 'tools/call') return fail(-32601, `No method ${m.method}`); const t = Object.hasOwn(TOOLS, p.name) && TOOLS[p.name]; if (!t) return fail(-32602, `No tool ${p.name}`); const miss = t[2].filter(k => typeof p.arguments?.[k] !== 'string'); if (miss.length) return done({ content: [{ type: 'text', text: `Missing: ${miss.join(', ')}` }], isError: true });
  try { return done({ content: [{ type: 'text', text: await t[3](p.arguments || {}) }], isError: false }); } catch (e) { return done({ content: [{ type: 'text', text: e.code === 'ENOENT' ? `There is no ${p.arguments.page}` : e.message }], isError: true }); }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) createInterface({ input: process.stdin }).on('line', async l => { if (!l.trim()) return; let m; try { m = JSON.parse(l); } catch { return process.stdout.write('{"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"Not JSON"}}\n'); } const r = await answer(m); if (r) process.stdout.write(JSON.stringify(r) + '\n'); }).on('close', () => process.exit(0));
