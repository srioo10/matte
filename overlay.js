// Runs inside the page, next to looks.mjs (the server puts both in one module). Reads the page's styles, shows the looks on it, and measures it again for `check`.
const CFG = window.__matte, THUMB = /^matte:(\d+)$/.exec(window.name)?.[1];
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const rgb = c => { if (!c || /^rgba?\([\d., ]+\)$/.test(c)) return c; canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data; return `rgba(${r}, ${g}, ${b}, ${a / 255})`; };
const colours = v => v && v.replace(/(?:oklch|oklab|lch|lab|color|hsla?)\([^()]*\)/g, rgb);
const PROPS = ['backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'borderTopLeftRadius', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'padding', 'gap', 'fontSize', 'fontWeight', 'letterSpacing', 'fontFamily', 'lineHeight', 'backdropFilter'];
const style = e => { const c = getComputedStyle(e), s = {}; for (const p of PROPS) s[p] = /olor|Image|Shadow/.test(p) ? colours(c[p]) : c[p]; if (s.gap === 'normal' || !/flex|grid/.test(c.display)) s.gap = ''; return s; };
const HEAD = 'h1,h2,h3,h4', BUTTON = 'button,[role=button],input[type=submit],input[type=button]', INPUT = 'input:not([type=submit]):not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select';

/** A selector the person's own code would use, not a generated one. */
function selector(e) {
  if (e === document.body) return 'body'; if (e.id && !/\d{3,}|:/.test(e.id)) return '#' + CSS.escape(e.id);
  const cls = [...e.classList].filter(c => !/^(css|sc|jsx)-|[A-Za-z0-9]{5,}_{2}|\d{4,}/.test(c)).slice(0, 3).map(c => '.' + CSS.escape(c)).join(''); if (cls) return e.localName + cls;
  const p = e.parentElement && e.parentElement !== document.body ? selector(e.parentElement) + ' > ' : ''; return p.split(' > ').length > 4 ? e.localName : p + e.localName;
}
/** Everything on the page that a look can touch, in groups that look the same and have the same selector. */
function read(scope) {
  const root = scope || document.body, groups = new Map(), page = (() => { for (const e of [document.body, document.documentElement]) { const c = parse(rgb(getComputedStyle(e).backgroundColor)); if (c?.a) return c; } return { r: 255, g: 255, b: 255, a: 1 }; })();
  for (const e of [...(scope ? [] : [document.body]), ...(scope ? [root] : []), ...all('*', root)]) {
    if (e.closest('#matte-ui,script,style,svg,noscript,template,head') || e.offsetParent === null && e !== document.body && getComputedStyle(e).position !== 'fixed') continue;
    const s = style(e), box = e.getBoundingClientRect(), bg = parse(s.backgroundColor), filled = bg?.a > .02 || /gradient/.test(s.backgroundImage), lined = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', shade = s.boxShadow !== 'none', own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    const role = e === document.body ? 'page' : e.matches(BUTTON) || e.localName === 'a' && filled && box.height < 80 ? 'button' : e.matches(INPUT) ? 'input' : e.matches(HEAD) ? 'heading' : filled || shade || lined && box.width > 60 && box.height > 30 ? 'surface' : own ? 'text' : s.gap ? 'layout' : null;
    if (!role) continue; s.height = box.height; s.card = role === 'surface' && (shade || lined && parseFloat(s.borderTopLeftRadius) >= 0 && getComputedStyle(e).borderBottomWidth !== '0px' || parseFloat(s.borderTopLeftRadius) > 0) && box.width < innerWidth * .98;
    if (role === 'heading' && own === false && !e.textContent.trim()) continue; const sel = selector(e), key = [role, sel, ...PROPS.map(p => s[p]), s.card].join('|');
    if (!groups.has(key)) groups.set(key, { role, sel, s, els: [], area: 0 }); const g = groups.get(key); g.els.push(e); g.area += Math.max(1, box.width * box.height);
  }
  return { groups: [...groups.values()], page };
}
let seen, sheet, tagged = [];
function tag(scope) { tagged.forEach(e => e.removeAttribute('data-matte')); tagged = []; sheet && (sheet.textContent = ''); seen = read(scope); seen.groups.forEach((g, i) => g.els.forEach(e => { e.setAttribute('data-matte', i); tagged.push(e); })); }
const GRAIN = a => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 ${(a * .22).toFixed(3)} 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`)}")`;
const dash = p => p.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
/** Puts a look on the page and gives back what it changed, group by group. */
function wear(k) {
  if (!sheet) { sheet = document.createElement('style'); sheet.id = 'matte-sheet'; document.head.append(sheet); } if (!k) { sheet.textContent = ''; return []; }
  const { groups, page } = seen, mode = toLch(page).l > .55 ? 'light' : 'dark', now = new Map(), before = new Map(), rows = [], base = turn({ ...seen.groups.find(g => g.role === 'page')?.s, backgroundColor: css(page).startsWith('#') ? `rgb(${page.r}, ${page.g}, ${page.b})` : css(page) }, 'page', k, page, mode);
  const ground = base.behind;
  for (const g of groups) {                                                                          // parents come first, so the colour behind each group is known
    const e = g.els[0]; let p = e.parentElement, under = ground, was = page; while (p) { if (now.has(p)) { under = now.get(p); was = before.get(p); break; } p = p.parentElement; }
    const s = { ...g.s, was }; if (g.role === 'page') s.backgroundColor = `rgb(${page.r}, ${page.g}, ${page.b})`; const { out, behind } = turn(s, g.role, k, under, mode), bg = parse(g.s.backgroundColor), wasBg = bg?.a ? over(bg, was) : was;
    g.els.forEach(x => { now.set(x, behind); before.set(x, wasBg); }); if (g.role === 'page' && k.grain > .05) out.backgroundImage = GRAIN(k.grain); if (Object.keys(out).length) rows.push({ g, out, i: groups.indexOf(g) });
  }
  sheet.textContent = rows.map(({ out, i }) => `[data-matte="${i}"]{${Object.entries(out).map(([p, v]) => `${dash(p)}:${v} !important`).join(';')}}`).join('\n') + (k.motion === false ? '\n*{transition:none!important}' : '\n[data-matte]{transition:background-color .25s,color .25s,box-shadow .25s,border-radius .25s}'); return rows;
}
const LONG = { borderRadius: 'borderTopLeftRadius', borderWidth: 'borderTopWidth', borderStyle: 'borderTopStyle', borderColor: 'borderTopColor' };
/** What the page has to measure like once the code is written: read back from the preview itself. */
function spec(rows) {
  const byRule = new Map(); settle();
  for (const { g, out } of rows) { const s = style(g.els[0]), change = Object.entries(out).map(([p, v]) => ({ p: dash(p), from: g.s[LONG[p] || p], to: v, measured: s[LONG[p] || p] })).filter(c => c.from !== c.measured); if (!change.length) continue; const up = g.els[0].parentElement, mum = up && rows.find(r => r.i === +up.dataset.matte); for (const c of change) if (c.p === 'color' && mum?.out.color === out.color && mum.g.s.color === g.s.color) c.inherited = true; const key = g.sel + JSON.stringify(change.map(c => [c.p, c.to])); const had = byRule.get(key); if (had) { had.count += g.els.length; had.area += g.area; } else byRule.set(key, { sel: g.sel, role: g.role, count: g.els.length, area: Math.round(g.area), at: where(g.els[0]), change }); }
  const texts = rows.filter(r => ['text', 'heading', 'button'].includes(r.g.role)); return { rules: [...byRule.values()].sort((a, b) => b.area - a.area), texts: texts.length };
}
const where = e => { const out = []; for (; e && e !== document.body; e = e.parentElement) out.unshift([...e.parentElement.children].filter(x => !x.id.startsWith('matte')).indexOf(e)); return out; };
const at = path => path.reduce((e, i) => e && [...e.children].filter(x => !x.id.startsWith('matte'))[i], document.body);
const num = v => (v.match(/-?[\d.]+/g) || []).map(Number);
/** How far a measured value may be off: colours by eye, sizes by 1.5px. */
function matches(p, want, got) {
  if (want === got) return true; const a = parse(want), b = parse(got); if (/color/.test(p) && a && b) { const x = toLch(a), y = toLch(b), h = (x.h - y.h) * Math.PI / 180; return Math.abs(a.a - b.a) < .08 && Math.hypot(x.l - y.l, Math.sqrt(Math.max(0, x.c ** 2 + y.c ** 2 - 2 * x.c * y.c * Math.cos(h)))) < .025; }
  if (p === 'background-image') return /gradient|url/.test(want) === /gradient|url/.test(got); if (p === 'box-shadow') { if ((want === 'none') !== (got === 'none')) return false; const x = num(want), y = num(got); return Math.abs(Math.max(...x.slice(4)) - Math.max(...y.slice(4))) <= Math.max(6, .4 * Math.max(...x.slice(4))); }
  if (p === 'font-family') return want.split(',').some(f => f.trim().replace(/["']/g, '') === got.split(',')[0].trim().replace(/["']/g, '')) || want.split(',').at(-1).trim() === got.split(',').at(-1).trim();
  const x = num(want), y = num(got); if (!x.length || !y.length) return false; return x.every((v, i) => Math.abs(v - (y[i] ?? y[0])) <= (p === 'letter-spacing' ? .4 : p === 'font-weight' ? 60 : 1.5));
}
/** Ends every fade, so nothing is measured halfway. */
const settle = () => document.getAnimations().forEach(a => { try { a.finish(); } catch { a.cancel(); } });      // endless ones can't finish
function measure(rules) {
  wear(null); settle(); const off = []; let good = 0;
  for (const r of rules) { let e = at(r.at); try { if (!e || !e.matches(r.sel)) e = $(r.sel); } catch { /* a selector this page can't read */ } if (!e) { off.push({ sel: r.sel, p: 'element', want: 'on the page', got: 'not found' }); continue; } const s = style(e); for (const c of r.change) { const key = Object.keys(LONG).find(k => dash(k) === c.p), got = s[key ? LONG[key] : c.p.replace(/-(.)/g, (_, x) => x.toUpperCase())]; matches(c.p, c.measured, got) ? good++ : off.push({ sel: r.sel, p: c.p, want: c.to, got }); } }
  return { good, off };
}
const send = (path, body) => fetch(`/__matte/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-matte': CFG.token }, body: JSON.stringify(body) }).then(r => r.json());

// ---------- what you see ----------
const STYLE = `:host{all:initial}*{box-sizing:border-box;font:500 13px/1.35 system-ui,sans-serif}.bar{position:fixed;inset:auto 0 0 0;z-index:2147483647;background:#191a1c;color:#ecebe7;display:grid;grid-template-columns:minmax(0,1fr) 292px;box-shadow:0 -1px 0 #35363a;transition:transform .2s}
.bar.away{transform:translateY(calc(100% - 38px))}.top{grid-column:1/-1;display:flex;align-items:center;gap:14px;height:38px;padding:0 14px;border-bottom:1px solid #2c2d30}.top b{font-weight:600}.top i{font-style:normal;color:#a3a29c}.top span{flex:1}
.looks{display:flex;gap:10px;padding:12px 14px;overflow-x:auto}.look{width:228px;flex:none;padding:0;border:0;background:none;color:inherit;text-align:left;cursor:pointer}.pic{height:128px;overflow:hidden;border-radius:4px;background:#fff;outline:2px solid transparent;outline-offset:2px;position:relative}.look[aria-pressed=true] .pic{outline-color:#ecebe7}.look:focus-visible .pic,button:focus-visible,input:focus-visible{outline:2px solid #8ab4ff;outline-offset:2px}
.pic iframe{width:1280px;height:720px;border:0;transform:scale(.178);transform-origin:0 0;pointer-events:none}.look strong{display:block;margin-top:9px;font-weight:600}.look small{display:block;color:#a3a29c;font-size:12px;margin-top:1px}.side{border-left:1px solid #2c2d30;padding:12px 14px;display:grid;gap:7px;align-content:start}
label{display:grid;grid-template-columns:78px 1fr 40px;align-items:center;gap:8px;color:#c9c8c2}label output{text-align:right;color:#a3a29c;font-variant-numeric:tabular-nums}input[type=range]{width:100%;accent-color:#ecebe7;margin:0}input[type=text]{width:100%;background:#242528;border:1px solid #3a3b3f;color:inherit;border-radius:4px;padding:6px 8px}
.do{border:0;border-radius:4px;padding:8px 14px;background:#ecebe7;color:#191a1c;font-weight:600;cursor:pointer}.quiet{border:0;background:none;color:#c9c8c2;cursor:pointer;padding:6px 4px}.quiet:hover{color:#fff}.row{display:flex;gap:8px;align-items:center}.done{padding:22px 14px;grid-column:1/-1}@media(max-width:760px){.bar{grid-template-columns:1fr;max-height:62vh;overflow:auto}.side{border-left:0;border-top:1px solid #2c2d30}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
function ui() {
  const host = document.createElement('div'); host.id = 'matte-ui'; document.body.append(host); const root = host.attachShadow({ mode: 'open' }), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let pick = 0, tuned = { ...(CFG.looks[0].tuned || {}) }, strength = CFG.looks[0].strength || 1, scope = null, rows = [];
  root.innerHTML = `<style>${STYLE}</style><section class="bar" aria-label="Pick a look"><div class="top"><b>${esc(CFG.words)}</b><i>Which one did you picture?</i><span></span><button class="quiet" id="part">Only one part of the page</button><button class="quiet" id="was">Hold to see it as it was</button><button class="quiet" id="hide">Hide</button></div>
<div class="looks">${CFG.looks.map((l, i) => `<button class="look" aria-pressed="${!i}" data-i="${i}"><div class="pic"><iframe name="matte:${i}" src="${esc(location.pathname + location.search)}" tabindex="-1" loading="eager" title="${esc(l.name)}"></iframe></div><strong>${esc(l.name)}${l.before ? ' (yours last time)' : ''}</strong><small>${esc(l.see)}</small></button>`).join('')}</div>
<div class="side"><label>Strength<input type="range" id="strength" min="20" max="150" step="5"><output></output></label><label>Corners<input type="range" id="round" min="0" max="32"><output></output></label><label>Space<input type="range" id="space" min="60" max="180" step="5"><output></output></label><label>Headings<input type="range" id="size" min="70" max="180" step="5"><output></output></label><label>Colour<input type="range" id="chroma" min="0" max="180" step="5"><output></output></label><label>Hue<input type="range" id="accent" min="0" max="360"><output></output></label>
<input type="text" id="note" maxlength="300" placeholder="Anything else? (optional)" aria-label="Anything else"><div class="row"><button class="do" id="use">Use this look</button><button class="quiet" id="none">None of these</button></div></div></section>`;
  const q = s => root.querySelector(s), now = () => knobs(CFG.looks[pick].k, strength, tuned), show = () => { const k = now(); rows = wear(k); const set = (id, v, t) => { const i = q('#' + id); i.value = v; i.nextElementSibling.textContent = t; }; set('strength', strength * 100, Math.round(strength * 100) + '%'); set('round', k.round ?? 8, k.round == null ? 'as is' : Math.round(k.round) + 'px'); set('space', k.space * 100, Math.round(k.space * 100) + '%'); set('size', k.size * 100, Math.round(k.size * 100) + '%'); set('chroma', k.chroma * 100, Math.round(k.chroma * 100) + '%'); set('accent', k.accent ?? 0, k.accent == null ? 'as is' : Math.round(k.accent) + '°'); };
  root.querySelectorAll('.look').forEach(b => b.onclick = () => { pick = +b.dataset.i; tuned = { ...(CFG.looks[pick].tuned || {}) }; strength = CFG.looks[pick].strength || 1; root.querySelectorAll('.look').forEach(x => x.setAttribute('aria-pressed', x === b)); show(); });
  q('#strength').oninput = e => { strength = e.target.value / 100; show(); }; for (const [id, by] of [['round', 1], ['space', 100], ['size', 100], ['chroma', 100], ['accent', 1]]) q('#' + id).oninput = e => { tuned[id] = e.target.value / by; show(); };
  const was = q('#was'), off = () => wear(null), on = () => show(); was.onpointerdown = off; was.onpointerup = was.onpointerleave = on; was.onkeydown = e => e.key === ' ' && off(); was.onkeyup = on; q('#hide').onclick = e => { e.target.textContent = q('.bar').classList.toggle('away') ? 'Show' : 'Hide'; };
  q('#part').onclick = () => { if (scope) { scope = null; tag(); show(); q('#part').textContent = 'Only one part of the page'; return; } q('#part').textContent = 'Click the part you mean'; let old; const over_ = e => { if (old) old.style.outline = ''; if (e.target !== host) { old = e.target; old.style.outline = '2px solid #2f7bff'; } }, click = e => { if (e.target === host) return; e.preventDefault(); e.stopPropagation(); if (old) old.style.outline = ''; removeEventListener('mouseover', over_, true); removeEventListener('click', click, true); scope = e.target; tag(scope); show(); q('#part').textContent = 'Back to the whole page'; }; addEventListener('mouseover', over_, true); addEventListener('click', click, true); };
  const finish = (text, body) => send('pick', body).then(() => { q('.bar').innerHTML = `<div class="done" role="status">${text}</div>`; });
  q('#use').onclick = () => { rows = wear({ ...now(), motion: false }); const { rules } = spec(rows); finish('Sent. Your AI has the exact values now. Leave this tab open and it can check its own work.', { look: CFG.looks[pick].id, name: CFG.looks[pick].name, strength, tuned, knobs: now(), scope: scope && selector(scope), note: q('#note').value.trim(), rules, page: location.pathname }); };
  q('#none').onclick = () => { const n = q('#note'); if (!n.value.trim()) { n.placeholder = 'Say what you pictured, then press it again'; n.focus(); return; } wear(null); finish('Thanks. Your AI will come back with closer ones.', { none: true, note: n.value.trim() }); };
  show();
}
async function listen() { for (;;) { try { const r = await fetch('/__matte/next', { headers: { 'x-matte': CFG.token } }).then(r => r.json()); if (r.reload) { location.href = r.page || location.href; if (!r.page || r.page === location.pathname) location.reload(); return; } if (r.quit) return; } catch { await new Promise(r => setTimeout(r, 2000)); } } }
async function start() {
  await document.fonts?.ready; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60))); settle(); if (CFG.check && THUMB == null) { await send('measured', measure(CFG.check)); listen(); return; }
  if (CFG.picked) { listen(); return; } tag(); if (THUMB != null) { const l = CFG.looks[+THUMB]; if (l) wear(knobs(l.k, l.strength || 1, l.tuned)); return; } ui(); listen();
}
/** What an eye sees of one element, for the tests: its background with everything behind it, its text, shadow, corners, lines and room. */
function eye(e) {
  const s = style(e), stack = []; for (let p = e; p; p = p.parentElement) { const x = getComputedStyle(p), c = parse(rgb(x.backgroundColor)), g = [...colours(x.backgroundImage).matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(c => c.a > .3); stack.push(g.length ? { r: g.reduce((t, c) => t + c.r, 0) / g.length, g: g.reduce((t, c) => t + c.g, 0) / g.length, b: g.reduce((t, c) => t + c.b, 0) / g.length, a: 1 } : c); }
  const back = stack.reverse().reduce((u, c) => c && c.a ? over(c, u) : u, { r: 255, g: 255, b: 255, a: 1 }), text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()), box = e.getBoundingClientRect(), lined = s.borderTopStyle !== 'none' ? parseFloat(s.borderTopWidth) : 0, n = s.boxShadow === 'none' ? [0] : num(s.boxShadow.replace(/rgba?\([^)]*\)/g, '')), a = Math.max(0, ...[...s.boxShadow.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0]).a)), f = s.fontFamily.toLowerCase();
  return { back: toLch(back), ink: text && toLch(over(parse(s.color), back)), shadow: Math.max(...n.map(Math.abs)) * Math.min(1, a * 4), round: Math.min(parseFloat(s.borderTopLeftRadius) || 0, box.height / 2), line: lined, room: parseFloat(s.padding) || 0, size: parseFloat(s.fontSize), weight: +s.fontWeight, font: /mono|consol|courier/.test(f) ? 'mono' : /georgia|times|palatino|charter|garamond|playfair|(^|[^-])serif/.test(f.replace(/sans-serif/g, '')) ? 'serif' : /rounded|nunito|quicksand|comic|fredoka/.test(f) ? 'round' : 'sans', shine: /gradient/.test(s.backgroundImage), heavy: Math.sqrt(Math.max(1, box.width * box.height)) };
}
window.__matteDebug = { read, eye, settle, off: () => { wear(null); settle(); }, tag, wear, spec, measure, knobs: (id, s, t) => knobs(LOOKS[id].k, s, t) };
if (!window.__matteOn) { window.__matteOn = true; document.readyState === 'complete' ? start() : addEventListener('load', start); }
