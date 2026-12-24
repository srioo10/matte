// Runs inside the page, next to looks.mjs (the server puts both in one module). Reads the page's styles, shows the looks on it, and measures it again for `check`.
const CFG = window.__matte, THUMB = /^matte:(\d+)$/.exec(window.name)?.[1];
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const rgb = c => { if (!c || /^rgba?\([\d., ]+\)$/.test(c)) return c; canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data; return `rgba(${r}, ${g}, ${b}, ${a / 255})`; };
const colours = v => v && v.replace(/(?:oklch|oklab|lch|lab|color|hsla?)\([^()]*\)/g, rgb);
const PROPS = ['backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'borderTopLeftRadius', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'padding', 'gap', 'fontSize', 'fontWeight', 'letterSpacing', 'fontFamily', 'lineHeight', 'backdropFilter'];
const style = e => { const c = getComputedStyle(e), s = {}; for (const p of PROPS) s[p] = /olor|Image|Shadow/.test(p) ? colours(c[p]) : c[p]; if (s.gap === 'normal' || !/flex|grid/.test(c.display)) s.gap = '';
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(d => [c[`border${d}Style`] === 'none' ? 0 : parseFloat(c[`border${d}Width`]) || 0, colours(c[`border${d}Color`])]).filter(([w]) => w > 0); s.lines = sides.length; s.line = sides[0]?.[1] || ''; return s; };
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
    const role = e === document.body ? 'page' : e.matches(BUTTON) || e.localName === 'a' && filled && box.height < 80 ? 'button' : e.matches(INPUT) ? 'input' : e.matches(HEAD) ? 'heading' : filled || shade || lined && box.width > 60 && box.height > 30 ? 'surface' : own ? 'text' : s.gap || s.lines ? 'layout' : null;
    if (!role) continue; s.height = box.height; s.card = role === 'surface' && box.left > 1 && box.right < innerWidth - 1 && (shade || lined && parseFloat(s.borderTopLeftRadius) >= 0 && getComputedStyle(e).borderBottomWidth !== '0px' || parseFloat(s.borderTopLeftRadius) > 0) && box.width < innerWidth * .98;
    if (role === 'heading' && own === false && !e.textContent.trim()) continue; const sel = selector(e), key = [role, sel, ...PROPS.map(p => s[p]), s.card].join('|');
    if (!groups.has(key)) groups.set(key, { role, sel, s, els: [], area: 0 }); const g = groups.get(key); g.els.push(e); g.area += Math.max(1, box.width * box.height);
  }
  return { groups: [...groups.values()], page };
}
let seen, sheet, tagged = [];
// A look can also be CSS the AI wrote for this very page. Then there are three layers: that CSS, the colours borrowed from another look, and what the sliders do on top.
const layer = id => $('#' + id) || document.head.appendChild(Object.assign(document.createElement('style'), { id })), onlyIn = (css, scope) => scope ? `@scope (${selector(scope)}) {\n${css.replace(/(^|[,}\s])(:root|html|body)(?=[\s,{])/g, '$1:scope')}\n}` : css;
const INKS = ['backgroundColor', 'backgroundImage', 'color', 'borderTopColor'], every = () => [document.body, ...all('*', document.body)].filter(e => !e.closest('#matte-ui,script,style,svg,noscript,template')), taken = new Map(); let plain;
const bare = () => { for (const id of ['matte-own', 'matte-paint', 'matte-sheet']) layer(id).textContent = ''; sheet = layer('matte-sheet'); };
/** Every element's colours as they are in a look, so another look can wear them. */
function inks(i, scope) {
  const l = CFG.looks[i], key = i + (scope ? selector(scope) : ''); if (taken.has(key)) return taken.get(key); bare(); layer('matte-own').textContent = onlyIn(l.css || '', scope); settle(); tag(scope); const is = whatItIs(); if (Object.keys(l.k).length) { wear({ ...knobs(l.k, l.strength || 1, l.tuned || {}), motion: false }); settle(); }
  const out = { is, of: new Map(every().map(e => { const s = getComputedStyle(e); return [e, Object.fromEntries(INKS.map(p => [p, colours(s[p])]))]; })) }; taken.set(key, out); return out;
}
/** Puts look `i` on, with the colours of look `c`. After this the sliders work from there. */
let base = '';
function dress(i, c, scope) {
  const key = [i, c, scope && selector(scope)].join('|'); if (key === base) return; plain ||= new Map(every().map(e => [e, style(e)])); const mixed = i !== c && (CFG.looks[i].css || CFG.looks[c].css), from = mixed && inks(c, scope).of; bare(); layer('matte-own').textContent = onlyIn(CFG.looks[i].css || '', scope); settle(); base = key;
  every().forEach(e => e.removeAttribute('data-paint')); const own = new Map(every().map(e => [e, style(e)])), paint = new Map();
  if (mixed) { const sets = new Map(); for (const e of scope ? [scope, ...all('*', scope)] : every()) { const want = from.get(e), had = own.get(e); if (!want) continue; const out = Object.fromEntries(INKS.filter(p => want[p] !== had[p] && (p !== 'backgroundImage' || /gradient|none/.test(want[p])) && (p !== 'borderTopColor' || had.lines)).map(p => [p === 'borderTopColor' ? 'borderColor' : p, want[p]])); if (!Object.keys(out).length) continue; const k = JSON.stringify(out); if (!sets.has(k)) sets.set(k, sets.size); e.setAttribute('data-paint', sets.get(k)); paint.set(e, out); }
    layer('matte-paint').textContent = [...sets].map(([k, n]) => `[data-paint="${n}"]{${Object.entries(JSON.parse(k)).map(([p, v]) => `${dash(p)}:${v} !important`).join(';')}}`).join('\n'); settle(); }
  tag(scope); seen.own = own; seen.paint = paint;
}
/** What the AI still has to add to its own CSS, and what every place has to measure like in the end. */
function layered(rows) {
  settle(); const list = seen.groups.map((g, i) => ({ i, g: { ...g, s: { ...seen.own.get(g.els[0]), card: g.s.card, height: g.s.height } }, out: { ...seen.paint.get(g.els[0]), ...rows.find(r => r.i === i)?.out } })).filter(r => Object.keys(r.out).length), was = seen; seen = { ...seen, groups: seen.groups.map(g => ({ ...g, s: seen.own.get(g.els[0]) || g.s })) }; const add = spec(list); seen = was;
  const full = seen.groups.map(g => { const s = style(g.els[0]), had = plain.get(g.els[0]) || {}, back = Object.fromEntries(Object.entries(LONG).map(([a, b]) => [b, a])); return { sel: g.sel, role: g.role, at: where(g.els[0]), change: PROPS.filter(p => s[p] !== had[p] && !(p === 'borderTopColor' && !s.lines) && !(p === 'lineHeight')).map(p => ({ p: dash(back[p] || p), from: had[p], to: s[p], measured: s[p] })) }; }).filter(r => r.change.length); return { ...add, full };
}
function tag(scope) { tagged.forEach(e => e.removeAttribute('data-matte')); tagged = []; sheet && (sheet.textContent = ''); seen = read(scope); seen.groups.forEach((g, i) => g.els.forEach(e => { e.setAttribute('data-matte', i); tagged.push(e); })); }
const GRAIN = a => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 ${(a * .22).toFixed(3)} 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`)}")`;
/** The page's own ground, ink and main colour. */
function whatItIs() {
  if (seen.is) return seen.is; const bg = toLch(seen.page), ink = toLch(parse(rgb(getComputedStyle(document.body).color))), paint = g => { const c = parse(g.s.backgroundColor); if (c?.a > .5) return toLch(c); const n = [...g.s.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(m => toLch(parse(m[0]))); return n[n.length >> 1]; };
  const strong = seen.groups.flatMap(g => g.role === 'button' ? [[paint(g), 9 * g.area]] : g.role === 'text' ? [[toLch(parse(g.s.color)), g.area / 9]] : []).filter(([c]) => c && c.c > .06).sort((a, b) => b[1] - a[1])[0]; return seen.is = { mode: bg.l > .55 ? 'light' : 'dark', bg, ink, main: strong?.[0] || null };
}
const dash = p => p.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
/** Puts a look on the page and gives back what it changed, group by group. */
function wear(k) {
  sheet ||= layer('matte-sheet'); if (!k) { sheet.textContent = ''; return []; }
  const { groups, page } = seen, mode = whatItIs(), now = new Map(), before = new Map(), rows = [], base = turn({ ...seen.groups.find(g => g.role === 'page')?.s, backgroundColor: css(page).startsWith('#') ? `rgb(${page.r}, ${page.g}, ${page.b})` : css(page) }, 'page', k, page, mode);
  const ground = base.behind;
  for (const g of groups) {                                                                          // parents come first, so the colour behind each group is known
    const e = g.els[0]; let p = e.parentElement, under = ground, was = page; while (p) { if (now.has(p)) { under = now.get(p); was = before.get(p); break; } p = p.parentElement; }
    const s = { ...g.s, was }; if (g.role === 'page') s.backgroundColor = `rgb(${page.r}, ${page.g}, ${page.b})`; const { out, behind } = turn(s, g.role, k, under, mode), bg = parse(g.s.backgroundColor), wasBg = bg?.a ? over(bg, was) : was;
    g.els.forEach(x => { now.set(x, behind); before.set(x, wasBg); }); if (g.role === 'page' && k.grain > .05) out.backgroundImage = GRAIN(k.grain); if (Object.keys(out).length) rows.push({ g, out, i: groups.indexOf(g) });
  }
  sheet.textContent = rows.map(({ out, i }) => `[data-matte="${i}"]{${Object.entries(out).map(([p, v]) => `${dash(p)}:${v} !important`).join(';')}}`).join('\n') + (k.motion === false ? '\n*{transition:none!important}' : '\n[data-matte]{transition:background-color .25s,color .25s,box-shadow .25s,border-radius .25s}'); return rows;
}
const LONG = { borderRadius: 'borderTopLeftRadius', borderWidth: 'borderTopWidth', borderStyle: 'borderTopStyle', borderColor: 'borderTopColor' };
/** How strong a selector is: ids, then classes, then tags. */
const weight = sel => { const t = sel.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').replace(/:(?:is|not|has)\(/g, ' ').replace(/::[\w-]+/g, ' x'); return 1e4 * (t.match(/#[\w-]+/g) || []).length + 100 * (t.match(/\.[\w\\-]+|\[[^\]]*\]|:[\w-]+/g) || []).length + (t.replace(/[#.:][\w\\-]+|\[[^\]]*\]/g, ' ').match(/[a-z][\w-]*/gi) || []).length; };
const parts = sel => { const out = ['']; let deep = 0; for (const c of sel) { deep += '([{'.includes(c) - ')]}'.includes(c); if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out.map(s => s.trim()); };
/** The page's strongest rule for this element that says something about one of these properties. */
function strongest(e, props) {
  let top = 0, must = false; const go = list => { for (const r of list) { if (r.selectorText) { if (!props.some(p => r.style.getPropertyValue(p))) { if (r.cssRules?.length) go(r.cssRules); continue; } for (const s of parts(r.selectorText)) { let hit; try { hit = e.matches(s); } catch { hit = false; } if (hit) { top = Math.max(top, weight(s)); must ||= props.some(p => r.style.getPropertyPriority(p)); } } } if (r.cssRules?.length && (!r.media || matchMedia(r.media.mediaText).matches)) go(r.cssRules); } };
  for (const sh of document.styleSheets) { if (['matte-paint', 'matte-sheet'].includes(sh.ownerNode?.id) || sh.media.length && !matchMedia(sh.media.mediaText).matches) continue; try { go(sh.cssRules); } catch { /* a sheet from another site */ } } return { top, must };
}
/** The person's selector, made just strong enough to win against the page's own rules. */
function winning(e, sel, props) {
  const { top, must } = strongest(e, props); let up = e.parentElement, s = sel; while (weight(s) < top && up && up !== document.documentElement) { const p = up === document.body ? 'body' : up.id && !/\d{3,}|:/.test(up.id) ? '#' + CSS.escape(up.id) : up.localName + [...up.classList].slice(0, 2).map(c => '.' + CSS.escape(c)).join(''), next = sel.includes(' > ') || s !== sel ? `${p} ${s}` : `${p} ${sel}`; try { if (e.matches(next)) s = next; } catch { break; } up = up.parentElement; }
  const last = /[.#][\w\\-]+$/.exec(s)?.[0]; while (weight(s) < top && last && weight(s) + weight(last) < 9e5) s += last; return { sel: s, must };
}
/** A wide rule can catch elements it wasn't meant for. The narrower rule has to win, and what's caught by accident keeps its own value. */
function apartFrom(rules) {
  const hits = s => { try { return all(s).filter(e => !e.closest('#matte-ui')); } catch { return []; } }, said = r => r.change.filter(c => !c.inherited), of = e => rules.find(r => r.els.has(e));
  for (const r of rules) if (r.els.size === 1 && rules.some(o => o !== r && o.sel === r.sel)) { const e = [...r.els][0]; r.sel += `:nth-child(${[...e.parentElement.children].filter(x => !x.id.startsWith('matte')).indexOf(e) + 1})`; }
  const wide = rules.map(r => ({ r, on: hits(r.sel) })).sort((a, b) => b.on.length - a.on.length);
  for (const { r } of wide) for (const e of hits(r.sel)) {
    if (r.els.has(e) || !said(r).length) continue; let o = of(e); const s = style(e);
    for (const c of said(r)) { const p = LONG[c.p.replace(/-(.)/g, (_, x) => x.toUpperCase())] || c.p.replace(/-(.)/g, (_, x) => x.toUpperCase()), mine = o?.change.find(x => x.p === c.p); if (mine) { mine.inherited = false; continue; } if (matches(c.p, c.measured, s[p])) continue; if (p === 'borderTopColor' && !s.lines || p === 'gap' && !s.gap) continue; if (!o) { rules.push(o = { els: new Set([e]), sel: selector(e), role: 'text', count: 1, area: 1, at: where(e), change: [] }); } o.change.push({ p: c.p, from: s[p], to: s[p], measured: s[p] }); }
    if (o && said(o).length) for (let n = 0; weight(o.sel) <= weight(r.sel) && n < 6; n++) { const last = /[.#][\w\\-]+$/.exec(o.sel)?.[0], up = [...o.els][0].parentElement; o.sel = last && last[0] === '.' ? o.sel + last : n < 1 && up && up !== document.body ? `${selector(up)} > ${o.sel.split(' > ').at(-1)}` : `body ${o.sel}`; }
  }
  return rules.map(({ els, ...r }) => r).filter(r => r.change.length);
}
const LONGHANDS = { 'border-radius': 'border-top-left-radius', 'border-width': 'border-top-width', 'border-style': 'border-top-style', 'border-color': 'border-top-color', padding: 'padding-top', gap: 'row-gap' };
/** Does this element really get it from that parent, or does it set the same value itself? Change the parent for a moment and look. */
function follows(e, mum, prop) {
  const mine = ['matte-paint', 'matte-sheet'].map(id => $('#' + id)).filter(Boolean), had = mum.getAttribute('style'), mark = prop === 'color' ? 'rgb(1, 2, 3)' : 'matte-mark'; mine.forEach(s => s.disabled = true); mum.style.setProperty('transition', 'none', 'important'); mum.style.setProperty(prop, mark, 'important'); settle();
  const yes = getComputedStyle(e).getPropertyValue(prop) === mark; had == null ? mum.removeAttribute('style') : mum.setAttribute('style', had); mine.forEach(s => s.disabled = false); settle(); return yes;
}
/** What the page has to measure like once the code is written: read back from the preview itself. */
function spec(rows) {
  const byRule = new Map(); settle();
  for (const { g, out } of rows) { const s = style(g.els[0]), change = Object.entries(out).map(([p, v]) => ({ p: dash(p), from: g.s[LONG[p] || p], to: v, measured: s[LONG[p] || p] })).filter(c => c.from !== c.measured); if (!change.length) continue; for (const [css, p] of [['color', 'color'], ['font-family', 'fontFamily']]) { const c = change.find(c => c.p === css); if (!c) continue; let up = g.els[0].parentElement, mum; while (up && !(mum = rows.find(r => r.i === +(up.dataset.matte ?? -1) && r.out[p]))) up = up.parentElement; if (mum && mum.out[p] === out[p] && mum.g.s[p] === g.s[p] && follows(g.els[0], up, css)) c.inherited = true; } const { sel, must } = winning(g.els[0], g.sel, change.filter(c => !c.inherited).map(c => LONGHANDS[c.p] || c.p)); if (must) change.forEach(c => c.must = true); const key = sel + JSON.stringify(change.map(c => [c.p, c.to])); const had = byRule.get(key); if (had) { g.els.forEach(e => had.els.add(e)); had.count += g.els.length; had.area += g.area; } else byRule.set(key, { els: new Set(g.els), sel, role: g.role, count: g.els.length, area: Math.round(g.area), at: where(g.els[0]), change }); }
  const texts = rows.filter(r => ['text', 'heading', 'button'].includes(r.g.role)); return { rules: apartFrom([...byRule.values()]).sort((a, b) => b.area - a.area), vars: tokens(rows), texts: texts.length };
}
/** The page's own colour variables that say it all: every place with that colour turns into the same new one. */
function tokens(rows) {
  const names = new Map(); for (const sh of document.styleSheets) { let list; try { list = sh.cssRules; } catch { continue; } for (const r of list) if (r.selectorText && /(^|,)\s*(:root|html|body)\b/.test(r.selectorText)) for (const p of r.style) if (p.startsWith('--')) names.set(p, r.selectorText.split(',')[0].trim()); }
  const same = (a, b) => a && b && a.a === b.a && Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 2, out = [], see = [['backgroundColor', 'backgroundColor'], ['color', 'color'], ['line', 'borderColor']];
  for (const [name, on] of names) {
    const v = getComputedStyle(on.startsWith('body') ? document.body : document.documentElement).getPropertyValue(name).trim(), was = v && CSS.supports('color', v) && parse(rgb(v)); if (!was) continue; const to = new Set();
    seen.groups.forEach((g, i) => { const r = rows.find(r => r.i === i); for (const [from, p] of see) if (g.s[from] && same(parse(g.s[from]), was)) to.add(r?.out[p] || 'stays'); }); const one = [...to]; if (one.length === 1 && one[0] !== 'stays') out.push({ name, on, from: v, to: one[0] });
  }
  return out;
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
.sw{display:flex;gap:6px}.sw button{flex:1;height:22px;display:flex;border:0;border-radius:4px;overflow:hidden;padding:0;cursor:pointer;outline:2px solid transparent;outline-offset:2px}.sw button[aria-pressed=true]{outline-color:#ecebe7}.sw i{flex:1;height:100%}.lab{display:grid;grid-template-columns:78px 1fr;gap:8px;align-items:center;color:#c9c8c2}select{flex:1;min-width:0;background:#242528;border:1px solid #3a3b3f;color:inherit;border-radius:4px;padding:4px 2px;font-size:12px}.do{border:0;border-radius:4px;padding:8px 14px;background:#ecebe7;color:#191a1c;font-weight:600;cursor:pointer}.quiet{border:0;background:none;color:#c9c8c2;cursor:pointer;padding:6px 4px}.quiet:hover{color:#fff}.row{display:flex;gap:8px;align-items:center}.done{padding:22px 14px;grid-column:1/-1}@media(max-width:760px){.bar{grid-template-columns:1fr;max-height:62vh;overflow:auto}.side{border-left:0;border-top:1px solid #2c2d30}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
function ui() {
  const host = document.createElement('div'); host.id = 'matte-ui'; document.body.append(host); const root = host.attachShadow({ mode: 'open' }), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let pick = 0, paint = 0, tuned = { ...(CFG.looks[0].tuned || {}) }, strength = CFG.looks[0].strength || 1, scope = null, rows = [];
  root.innerHTML = `<style>${STYLE}</style><section class="bar" aria-label="Pick a look"><div class="top"><b>${esc(CFG.words)}</b><i>Which one did you picture?</i><span></span><button class="quiet" id="part">Only one part of the page</button><button class="quiet" id="was">Hold to see it as it was</button><button class="quiet" id="hide">Hide</button></div>
<div class="looks">${CFG.looks.map((l, i) => `<button class="look" aria-pressed="${!i}" data-i="${i}"><div class="pic"><iframe name="matte:${i}" src="${esc(location.pathname + location.search)}" tabindex="-1" loading="eager" title="${esc(l.name)}"></iframe></div><strong>${esc(l.name)}${l.before ? ' (yours last time)' : ''}</strong><small>${esc(l.see)}</small></button>`).join('')}</div>
<div class="side"><div class="lab">Colours of<div class="sw">${CFG.looks.map((l, i) => { const k = knobs(l.k, l.strength || 1, l.tuned || {}), w = l.css ? inks(i).is : whatItIs(), c = (x, kind) => css(over(colour(toRgb(x), k, kind, w), { r: 255, g: 255, b: 255, a: 1 })); return `<button data-c="${i}" aria-pressed="${!i}" aria-label="The colours of ${esc(l.name)}" title="The colours of ${esc(l.name)}"><i style="background:${c(w.bg, 'surface')};flex:2"></i><i style="background:${c(w.main || w.ink, 'surface')}"></i><i style="background:${c(w.ink, 'text')}"></i></button>`; }).join('')}</div></div><label>Strength<input type="range" id="strength" min="20" max="150" step="5"><output></output></label><label>Corners<input type="range" id="round" min="0" max="32"><output></output></label><label>Space<input type="range" id="space" min="60" max="180" step="5"><output></output></label><label>Headings<input type="range" id="size" min="70" max="180" step="5"><output></output></label><label>Weight<input type="range" id="weight" min="-300" max="300" step="100"><output></output></label><div class="lab">Type<div class="sw"><select id="font" aria-label="Typeface of the headings"></select><select id="text" aria-label="Typeface of the text"></select></div></div><label>Colour<input type="range" id="chroma" min="0" max="180" step="5"><output></output></label><label>Hue<input type="range" id="accent" min="0" max="360"><output></output></label>
<input type="text" id="note" maxlength="300" placeholder="Anything else? (optional)" aria-label="Anything else"><div class="row"><button class="do" id="use">Use this look</button><button class="quiet" id="none">None of these</button></div></div></section>`;
  const q = s => root.querySelector(s), made = () => paint === pick || CFG.looks[pick].css || CFG.looks[paint].css ? CFG.looks[pick].k : { ...CFG.looks[pick].k, ...Object.fromEntries(COLOURS.map(c => [c, CFG.looks[paint].k[c] ?? NOTHING[c]])) }, now = () => knobs(made(), strength, tuned), layers = CFG.looks.some(l => l.css), show = () => { if (layers) dress(pick, paint, scope); const k = now(); rows = wear(k); q('#strength').disabled = !Object.keys(CFG.looks[pick].k).length; const set = (id, v, t) => { const i = q('#' + id); i.value = v; i.nextElementSibling.textContent = t; }; set('strength', strength * 100, Math.round(strength * 100) + '%'); set('round', k.round ?? 8, k.round == null ? 'as is' : Math.round(k.round) + 'px'); set('space', k.space * 100, Math.round(k.space * 100) + '%'); set('size', k.size * 100, Math.round(k.size * 100) + '%'); set('chroma', k.chroma * 100, Math.round(k.chroma * 100) + '%'); set('weight', k.weight, k.weight ? (k.weight > 0 ? '+' : '') + Math.round(k.weight) : 'as is'); q('#font').value = k.font || ''; q('#text').value = k.text || ''; set('accent', k.accent ?? 0, k.accent == null ? 'as is' : Math.round(k.accent) + '°'); };
  root.querySelectorAll('.look').forEach(b => b.onclick = () => { pick = +b.dataset.i; tuned = { ...(CFG.looks[pick].tuned || {}) }; strength = CFG.looks[pick].strength || 1; paint = pick; press(); show(); });
  const press = () => { root.querySelectorAll('.look').forEach((x, i) => x.setAttribute('aria-pressed', i === pick)); root.querySelectorAll('[data-c]').forEach((x, i) => x.setAttribute('aria-pressed', i === paint)); }; root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { paint = +b.dataset.c; for (const c of COLOURS) delete tuned[c]; press(); show(); });
  q('#strength').oninput = e => { strength = e.target.value / 100; show(); }; for (const id of ['font', 'text']) { q('#' + id).innerHTML = `<option value="">${id === 'font' ? 'Headings' : 'Text'}: as is</option>` + Object.keys(FONTS).map(f => `<option value="${f}">${id === 'font' ? 'Headings' : 'Text'}: ${f}</option>`).join(''); q('#' + id).onchange = e => { tuned[id] = e.target.value || 'as is'; show(); }; }
  for (const [id, by] of [['weight', 1], ['round', 1], ['space', 100], ['size', 100], ['chroma', 100], ['accent', 1]]) q('#' + id).oninput = e => { tuned[id] = e.target.value / by; show(); };
  const was = q('#was'), off = () => { bare(); base = ''; }, on = () => show(); was.onpointerdown = off; was.onpointerup = was.onpointerleave = on; was.onkeydown = e => e.key === ' ' && off(); was.onkeyup = on; q('#hide').onclick = e => { e.target.textContent = q('.bar').classList.toggle('away') ? 'Show' : 'Hide'; };
  q('#part').onclick = () => { if (scope) { scope = null; if (!layers) tag(); show(); q('#part').textContent = 'Only one part of the page'; return; } q('#part').textContent = 'Click the part you mean'; let old; const over_ = e => { if (old) old.style.outline = ''; if (e.target !== host) { old = e.target; old.style.outline = '2px solid #2f7bff'; } }, click = e => { if (e.target === host) return; e.preventDefault(); e.stopPropagation(); if (old) old.style.outline = ''; removeEventListener('mouseover', over_, true); removeEventListener('click', click, true); scope = e.target; if (!layers) tag(scope); show(); q('#part').textContent = 'Back to the whole page'; }; addEventListener('mouseover', over_, true); addEventListener('click', click, true); };
  const finish = (text, body) => send('pick', body).then(() => { q('.bar').innerHTML = `<div class="done" role="status">${text}</div>`; });
  q('#use').onclick = () => { rows = wear({ ...now(), motion: false }); const { rules, vars, full } = layers ? layered(rows) : spec(rows); finish('Sent. Your AI has the exact values now. Leave this tab open and it can check its own work.', { look: paint === pick ? CFG.looks[pick].id : `${CFG.looks[pick].id}+${CFG.looks[paint].id}`, name: CFG.looks[pick].name + (paint === pick ? '' : ` with the colours of ${CFG.looks[paint].name}`), k: made(), strength, tuned, knobs: now(), scope: scope && selector(scope), note: q('#note').value.trim(), rules, vars, full, css: CFG.looks[pick].css && onlyIn(CFG.looks[pick].css, scope), like: CFG.looks[pick].css && essence(), page: location.pathname }); };
  q('#none').onclick = () => { const n = q('#note'); if (!n.value.trim()) { n.placeholder = 'Say what you pictured, then press it again'; n.focus(); return; } bare(); finish('Thanks. Your AI will come back with closer ones.', { none: true, note: n.value.trim() }); };
  show();
}
async function listen() { for (;;) { try { const r = await fetch('/__matte/next', { headers: { 'x-matte': CFG.token } }).then(r => r.json()); if (r.reload) { location.href = r.page || location.href; if (!r.page || r.page === location.pathname) location.reload(); return; } if (r.quit) return; } catch { await new Promise(r => setTimeout(r, 2000)); } } }
/** A tab in the background never gets a frame, so it can't be the only thing to wait for: the check runs while the person is back in their editor. */
async function start() {
  await document.fonts?.ready; await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 60)); setTimeout(r, 1000); }); settle(); if (CFG.check && THUMB == null) { await send('measured', measure(CFG.check)); listen(); return; }
  if (CFG.picked) { listen(); return; } tag(); if (THUMB != null) { const l = CFG.looks[+THUMB]; if (l) { if (l.css) { layer('matte-own').textContent = l.css; settle(); tag(); } if (Object.keys(l.k).length) wear(knobs(l.k, l.strength || 1, l.tuned)); } return; } if (CFG.looks.some(l => l.css)) plain = new Map(every().map(e => [e, style(e)])); ui(); listen();
}
/** A picked look in a few knobs, so the same words can bring it back on another page. */
function essence() {
  const g = seen.groups, big = f => g.filter(f).sort((a, b) => b.area - a.area)[0]?.s, is = whatItIs(), card = big(x => x.s.card), head = big(x => x.role === 'heading'), text = big(x => x.role === 'text'), face = s => { const f = (s?.fontFamily || '').toLowerCase(); return /mono|consol|courier/.test(f) ? 'mono' : /georgia|times|palatino|garamond|playfair|(^|[^-])serif/.test(f.replace(/sans-serif/g, '')) ? 'serif' : /rounded|nunito|quicksand|fredoka/.test(f) ? 'round' : 'sans'; }, hex = c => css({ ...toRgb(c), a: 1 }), r = card && Math.min(32, parseFloat(card.borderTopLeftRadius) || 0);
  const bg = card && parse(card.backgroundColor); return { page: hex(is.bg), ink: hex(is.ink), ...(is.main ? { main: hex(is.main) } : {}), ...(bg?.a > .5 ? { card: css({ ...bg, a: 1 }) } : {}), ...(r != null ? { round: r } : {}), ...(card ? { shadow: card.boxShadow === 'none' ? 'none' : 'soft' } : {}), font: face(head), text: face(text) };
}
/** What an eye sees of one element, for the tests: its background with everything behind it, its text, shadow, corners, lines and room. */
function eye(e) {
  const s = style(e), stack = []; for (let p = e; p; p = p.parentElement) { const x = getComputedStyle(p), c = parse(rgb(x.backgroundColor)), g = [...colours(x.backgroundImage).matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(c => c.a > .3); stack.push(g.length ? { r: g.reduce((t, c) => t + c.r, 0) / g.length, g: g.reduce((t, c) => t + c.g, 0) / g.length, b: g.reduce((t, c) => t + c.b, 0) / g.length, a: 1 } : c); }
  const back = stack.reverse().reduce((u, c) => c && c.a ? over(c, u) : u, { r: 255, g: 255, b: 255, a: 1 }), text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()), box = e.getBoundingClientRect(), lined = s.borderTopStyle !== 'none' ? parseFloat(s.borderTopWidth) : 0, n = s.boxShadow === 'none' ? [0] : num(s.boxShadow.replace(/rgba?\([^)]*\)/g, '')), a = Math.max(0, ...[...s.boxShadow.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0]).a)), f = s.fontFamily.toLowerCase();
  return { back: toLch(back), ink: text && toLch(over(parse(s.color), back)), shadow: Math.max(...n.map(Math.abs)) * Math.min(1, a * 4), round: Math.min(parseFloat(s.borderTopLeftRadius) || 0, box.height / 2), line: lined, room: parseFloat(s.padding) || 0, size: parseFloat(s.fontSize), weight: +s.fontWeight, font: /mono|consol|courier/.test(f) ? 'mono' : /georgia|times|palatino|charter|garamond|playfair|(^|[^-])serif/.test(f.replace(/sans-serif/g, '')) ? 'serif' : /rounded|nunito|quicksand|comic|fredoka/.test(f) ? 'round' : 'sans', shine: /gradient/.test(s.backgroundImage), heavy: Math.sqrt(Math.max(1, box.width * box.height)) };
}
window.__matteDebug = { read, eye, settle, off: () => { bare(); base = ''; settle(); }, tag, wear, spec, measure, knobs: (id, s, t) => knobs(typeof id === 'string' ? LOOKS[id].k : id, s, t) };
if (!window.__matteOn) { window.__matteOn = true; document.readyState === 'complete' ? start() : addEventListener('load', start); }
