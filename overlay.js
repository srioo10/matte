// Runs inside the page, next to looks.mjs (the server puts both in one module). Reads the page's styles, shows the looks on it, and measures it again for `check`.
const CFG = window.__matte, THUMB = /^matte:(\d+)$/.exec(window.name)?.[1];
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const rgb = c => { if (!c || /^rgba?\([\d., ]+\)$/.test(c)) return c; canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data; return `rgba(${r}, ${g}, ${b}, ${a / 255})`; };
const colours = v => v && v.replace(/(?:oklch|oklab|lch|lab|color|hsla?)\([^()]*\)/g, rgb);
const PROPS = ['backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'borderTopLeftRadius', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'padding', 'gap', 'marginTop', 'marginBottom', 'fontSize', 'fontWeight', 'letterSpacing', 'fontFamily', 'lineHeight', 'backdropFilter'];
/** A margin that the page leaves to the browser. It measures like any other number, but it isn't one. */
const auto = (e, p) => { try { return String(e.computedStyleMap().get(dash(p))) === 'auto'; } catch { return !!e.parentElement && /flex|grid/.test(getComputedStyle(e.parentElement).display); } };
const style = e => { const c = getComputedStyle(e), s = {}; for (const p of PROPS) s[p] = /olor|Image|Shadow/.test(p) ? colours(c[p]) : c[p]; if (s.gap === 'normal' || !/flex|grid/.test(c.display)) s.gap = '';
  for (const p of ['marginTop', 'marginBottom']) if (c.display === 'inline' || auto(e, p)) s[p] = '';
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(d => [c[`border${d}Style`] === 'none' ? 0 : parseFloat(c[`border${d}Width`]) || 0, colours(c[`border${d}Color`])]).filter(([w]) => w > 0); s.lines = sides.length; s.line = sides[0]?.[1] || ''; return s; };
const HEAD = 'h1,h2,h3,h4', BUTTON = 'button,[role=button],input[type=submit],input[type=button]', INPUT = 'input:not([type=submit]):not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select';

/** Something that only makes room: a plain section, a wrapper, a list. */
const roomy = s => [s.marginTop, s.marginBottom, ...s.padding.split(' ')].some(v => parseFloat(v) >= 4);
/** Everything on the page that a look can touch, in groups that look the same and have the same selector. */
function read(scope) {
  const root = scope || document.body, groups = new Map(), page = (() => { for (const e of [document.body, document.documentElement]) { const s = getComputedStyle(e), c = parse(rgb(s.backgroundColor)); if (c?.a) return c; const n = [...colours(s.backgroundImage).matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(c => c.a > .5); if (n.length) return { ...Object.fromEntries(['r', 'g', 'b'].map(v => [v, Math.round(n.reduce((t, c) => t + c[v], 0) / n.length)])), a: 1 }; } return { r: 255, g: 255, b: 255, a: 1 }; })();
  for (const e of [...(scope ? [] : [document.body]), ...(scope ? [root] : []), ...all('*', root)]) {
    if (e.closest('#matte-ui,script,style,svg,noscript,template,head') || e.offsetParent === null && e !== document.body && getComputedStyle(e).position !== 'fixed') continue;
    const s = style(e), box = e.getBoundingClientRect(), bg = parse(s.backgroundColor), filled = bg?.a > .02 || /gradient/.test(s.backgroundImage), lined = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', shade = s.boxShadow !== 'none', own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    const role = e === document.body ? 'page' : e.matches(BUTTON) || e.localName === 'a' && filled && box.height < 80 ? 'button' : e.matches(INPUT) ? 'input' : e.matches(HEAD) ? 'heading' : filled || shade || lined && box.width > 60 && box.height > 30 ? 'surface' : own ? 'text' : s.gap || s.lines ? 'layout' : roomy(s) ? 'layout' : null;
    if (!role || role === 'surface' && !own && box.width < 15 && box.height < 15 && toLch(bg?.a ? bg : { r: 0, g: 0, b: 0, a: 1 }).c > .06) continue;          // a little coloured dot says something: red stays red
    s.only = role === 'layout' && !s.gap && !s.lines; s.row = e.matches('td,th,li > a,nav a,[role=tab]'); s.height = box.height; s.card = role === 'surface' && box.left > 1 && box.right < innerWidth - 1 && (shade || lined && parseFloat(s.borderTopLeftRadius) >= 0 && getComputedStyle(e).borderBottomWidth !== '0px' || parseFloat(s.borderTopLeftRadius) > 0) && box.width < innerWidth * .98;
    s.band = role === 'surface' && box.width > innerWidth * .96 && box.height < Math.max(620, innerHeight * .8) && (/^(header|footer|nav)$/.test(e.localName) || box.height < innerHeight * .8); if (!bg?.a && filled) { const n = [...s.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(c => c.a > .3); if (n.length) s.fill = { ...Object.fromEntries(['r', 'g', 'b'].map(v => [v, n.reduce((t, c) => t + c[v], 0) / n.length])), a: 1 }; }
    if (role === 'heading' && own === false && !e.textContent.trim()) continue; const sel = selector(e), key = [role, sel, ...PROPS.map(p => s[p]), s.card].join('|');
    if (!groups.has(key)) groups.set(key, { role, sel, s, els: [], area: 0 }); const g = groups.get(key); g.els.push(e); g.area += Math.max(1, box.width * box.height);
  }
  return { groups: [...groups.values()], page, ground: eye(document.body).back };
}
let seen, sheet, worn, tagged = [];
// A look can also be CSS the AI wrote for this very page. Then there are three layers: that CSS, the colours borrowed from another look, and what the sliders do on top.
const FIRM = ':not(#m#m#m#m)', layer = id => $('#' + id) || document.head.appendChild(Object.assign(document.createElement('style'), { id })), onlyIn = (css, scope) => scope ? `@scope (${selector(scope)}) {\n${css.replace(/(^|[,}\s])(:root|html|body)(?=[\s,{])/g, '$1:scope')}\n}` : css;
const INKS = ['backgroundColor', 'backgroundImage', 'color', 'borderTopColor'], every = () => [document.body, ...all('*', document.body)].filter(e => !e.closest('#matte-ui,script,style,svg,noscript,template')), taken = new Map(); let plain;
const bare = () => { for (const id of ['matte-own', 'matte-paint', 'matte-sheet', 'matte-move']) layer(id).textContent = ''; sheet = layer('matte-sheet'); };
/** Every element's colours as they are in a look, so another look can wear them. */
function inks(i, scope) {
  const l = CFG.looks[i], key = i + (scope ? selector(scope) : ''); if (taken.has(key)) return taken.get(key); bare(); layer('matte-own').textContent = onlyIn(l.css || '', scope); settle(); tag(scope); const is = whatItIs(); if (Object.keys(l.k).length) { wear({ ...lit(l.k, l.strength || 1, l.tuned || {}), motion: false }); settle(); }
  const out = { is, of: new Map(every().map(e => { const s = getComputedStyle(e); return [e, Object.fromEntries(INKS.map(p => [p, colours(s[p])]))]; })) }; taken.set(key, out); return out;
}
/** Puts look `i` on, with the colours of look `c`. After this the sliders work from there. */
let base = '';
function dress(i, c, scope) {
  sort();
  const key = [i, c, scope && selector(scope)].join('|'); if (key === base) return; const mixed = i !== c && (CFG.looks[i].css || CFG.looks[c].css), from = mixed && inks(c, scope).of; bare(); layer('matte-own').textContent = onlyIn(CFG.looks[i].css || '', scope); settle(); base = key;
  every().forEach(e => e.removeAttribute('data-paint')); const own = new Map(every().map(e => [e, style(e)])), paint = new Map();
  if (mixed) { const sets = new Map(); for (const e of scope ? [scope, ...all('*', scope)] : every()) { const want = from.get(e), had = own.get(e); if (!want) continue; const out = Object.fromEntries(INKS.filter(p => want[p] !== had[p] && (p !== 'backgroundImage' || /gradient|none/.test(want[p])) && (p !== 'borderTopColor' || had.lines)).map(p => [p === 'borderTopColor' ? 'borderColor' : p, want[p]])); if (!Object.keys(out).length) continue; const k = JSON.stringify(out); if (!sets.has(k)) sets.set(k, sets.size); e.setAttribute('data-paint', sets.get(k)); paint.set(e, out); }
    layer('matte-paint').textContent = [...sets].map(([k, n]) => `[data-paint="${n}"]${FIRM}{${Object.entries(JSON.parse(k)).map(([p, v]) => `${dash(p)}:${v} !important`).join(';')}}`).join('\n'); settle(); }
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
  const strong = seen.groups.flatMap(g => g.role === 'button' ? [[paint(g), 9 * g.area]] : g.role === 'text' ? [[toLch(parse(g.s.color)), g.area / 9]] : []).filter(([c]) => c && c.c > .06).sort((a, b) => b[1] - a[1])[0]; return seen.is = { mono: MONO.test(getComputedStyle(document.body).fontFamily), mode: bg.l > .55 ? 'light' : 'dark', bg, ink, main: strong?.[0] || null };
}
/** The knobs with the light or dark switch worked in: only where the look isn't already on that side of this page. */
function lit(look, strength, tuned, is = whatItIs()) {
  const k = knobs(look, strength, tuned), at = palette(k, is) || is; return !tuned.ground || (at.bg.l > .55 ? 'light' : 'dark') === tuned.ground ? k : { ...k, ...flip(at, tuned.ground) };
}
/** The knobs of look `i` with the colours of look `c` and what the person set on top. */
const mixed = (i, c) => c === i || CFG.looks[i].css || CFG.looks[c].css ? { ...CFG.looks[i].k, own: true } : { ...CFG.looks[i].k, ...Object.fromEntries(COLOURS.map(x => [x, CFG.looks[c].k[x] ?? NOTHING[x]])) };
const ASIS = { id: 'as-is', name: 'As it is', see: 'Your page, untouched.', k: {} }; let layers = false;
/** Puts one look on, with what the person changed on top. Gives back what it did, group by group. `still`: without any fading. */
function putLook(look, tuned = {}, still = false) {
  if (CFG.looks[0] !== look) { CFG.looks[0] = look; layers = !!look.css; taken.clear(); bare(); base = ''; settle(); if (!layers) tag(); } if (layers) dress(0, 0, null);
  return Object.keys({ ...look.k, ...tuned }).length ? wear({ ...lit(mixed(0, 0), 1, tuned), ...(still ? { motion: false } : {}) }) : wear(null);
}
/** Loads typefaces from Google Fonts, through matte. Gives back the ones that didn't come. */
const linked = new Map(); async function faces(fonts = []) {
  const soon = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]); await Promise.all(fonts.map(f => { if (!linked.has(f)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', id: 'matte-face-' + linked.size, href: `/__matte/f/css?family=${f.replace(/ /g, '+')}&display=swap` }); linked.set(f, soon(new Promise(r => { l.onload = l.onerror = r; }), 9000)); document.head.append(l); } return linked.get(f); }));
  await Promise.all(fonts.map(f => soon(Promise.all((f.split('@')[1] || '400').split(';').slice(0, 6).map(w => document.fonts.load(`${/^1,/.test(w) && /ital/.test(f) ? 'italic ' : ''}${parseInt(w.split(',').at(-1)) || 400} 20px "${famOf(f)}"`).catch(() => {}))), 9000)));
  const lost = fonts.map(famOf).filter(n => ![...document.fonts].some(x => x.family.replace(/["']/g, '') === n && x.status === 'loaded')); for (const f of fonts) if (lost.includes(famOf(f))) linked.delete(f); return lost;      // so it's asked for again next time
}
const dash = p => p.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
/** Puts a look on the page and gives back what it changed, group by group. */
function wear(k) {
  sheet ||= layer('matte-sheet'); worn = k && { space: k.space, size: k.size, weight: k.weight, own: k.own }; if (!k) { sheet.textContent = ''; return []; }
  const { groups, page } = seen, mode = whatItIs(), now = new Map(), before = new Map(), rows = [], base = turn({ ...seen.groups.find(g => g.role === 'page')?.s, backgroundColor: css(page).startsWith('#') ? `rgb(${page.r}, ${page.g}, ${page.b})` : css(page) }, 'page', k, page, mode);
  const ground = base.behind; if (k.own) { mode.at = { page: seen.ground, ink: mode.ink, main: mode.main }; const most = {}; for (const g of groups) { const p = partOf({ ...g.s }, g.role, mode), c = parse(g.s.backgroundColor), t = parse(g.s.color), see = (n, v) => { if (v && !(most[n] > g.area)) { most[n] = g.area; mode.at[n] = toLch(v); } }; if (/card|band|block|main/.test(p.part) && c?.a > .5) see(p.part, c); if (/ink|soft|link/.test(p.tone) && g.role !== 'button') see(p.tone, t); if (g.s.lines && p.part === 'card') see('line', parse(g.s.line)); } } else delete mode.at;
  for (const g of groups) {                                                                          // parents come first, so the colour behind each group is known
    const e = g.els[0]; let p = e.parentElement, under = ground, was = page; while (p) { if (now.has(p)) { under = now.get(p); was = before.get(p); break; } p = p.parentElement; }
    const s = { ...g.s, was }; Object.assign(s, partOf(s, g.role, mode)); if (g.role === 'page') s.backgroundColor = `rgb(${page.r}, ${page.g}, ${page.b})`; const bg = parse(g.s.backgroundColor), wasBg = bg?.a ? over(bg, was) : g.s.fill || was; s.on = wasBg; if (k.band && g.role === 'surface' && bg?.a > .5 && mode.at?.band?.c > .06 && Math.hypot(...lab(toLch(bg)).map((v, i) => v - lab(mode.at.band)[i])) < .03) s.part = 'band';      // a block in the colour of the bar goes with the bar
    const { out, behind } = turn(s, g.role, k, under, mode);
    g.els.forEach(x => { now.set(x, behind); before.set(x, wasBg); }); if (g.role === 'page' && k.wash) { const now = palette(k, mode) || mode, main = k.main ? toLch(parse2(k.main)) : mode.main, w = wash(k.wash, { ...now, main }); out.backgroundImage = w.replace(/ 0 0 \/ .*$/, ''); if (k.wash === 'dots') out.backgroundSize = '14px 14px'; else if (k.wash === 'glow' || k.wash === 'fade') out.backgroundAttachment = 'fixed'; } if (g.role === 'page' && k.grain > .05) out.backgroundImage = GRAIN(k.grain) + (k.wash && k.wash !== 'none' ? ', ' + out.backgroundImage : ''); if (Object.keys(out).length) rows.push({ g, out, i: groups.indexOf(g) });
  }
  sheet.textContent = rows.map(({ out, i }) => `[data-matte="${i}"]${FIRM}{${Object.entries(out).map(([p, v]) => `${dash(p)}:${v} !important`).join(';')}}`).join('\n') + (k.ink ? '\n' + HINT : '') + (k.motion === false ? '\n*{transition:none!important}' : '\n[data-matte]{transition:background-color .25s,color .25s,box-shadow .25s,border-radius .25s}'); return rows;
}
/** New text colours reach the grey hints in fields too. */
const HINT = `:is(input,textarea)${FIRM}::placeholder{color:inherit!important;opacity:.7!important}`;
const LONG = { borderRadius: 'borderTopLeftRadius', borderWidth: 'borderTopWidth', borderStyle: 'borderTopStyle', borderColor: 'borderTopColor' };
/** How strong a selector is: ids, then classes, then tags. */
const weight = sel => { const t = sel.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').replace(/:(?:is|not|has)\(/g, ' ').replace(/::[\w-]+/g, ' x'); return 1e4 * (t.match(/#[\w-]+/g) || []).length + 100 * (t.match(/\.[\w\\-]+|\[[^\]]*\]|:[\w-]+/g) || []).length + (t.replace(/[#.:][\w\\-]+|\[[^\]]*\]/g, ' ').match(/[a-z][\w-]*/gi) || []).length; };
const parts = sel => { const out = ['']; let deep = 0; for (const c of sel) { deep += '([{'.includes(c) - ')]}'.includes(c); if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out.map(s => s.trim()); };
/** One step stronger, for an element with no class to repeat: "body body li" would match nothing, ":root:root li" does. Null if the page's selector starts at the root itself. */
const stronger = (e, sel) => { const next = sel.startsWith(':root') ? ':root' + sel : `:root ${sel}`; try { return e.matches(next) ? next : null; } catch { return null; } };
const OURS = ['matte-paint', 'matte-sheet', 'matte-move', 'matte-lay', 'matte-fix'];
/** The page's own selectors for this element. */
function owns(e) {
  const out = new Set(), go = list => { for (const r of list) { if (r.selectorText) for (const s of parts(r.selectorText)) { try { if (!/::|:hover|:focus|:active/.test(s) && e.matches(s)) out.add(s); } catch { /* nested, or too new for this browser */ } } if (r.cssRules?.length && (!r.media || matchMedia(r.media.mediaText).matches)) go(r.cssRules); } };
  for (const sh of document.styleSheets) if (!OURS.includes(sh.ownerNode?.id)) try { go(sh.cssRules); } catch { /* a sheet from another site */ } return [...out];
}
/** Where an element is, step by step. Only for elements that the page itself doesn't tell apart. */
const place = e => { const out = []; for (let x = e; x && x !== document.body; x = x.parentElement) out.unshift(`${x.localName}:nth-child(${[...x.parentElement.children].filter(y => !y.id.startsWith('matte')).indexOf(x) + 1})`); return ['body', ...out].join(' > '); };
/** The page's strongest rule for this element that says something about one of these properties. */
function strongest(e, props) {
  let top = 0, must = false; const go = list => { for (const r of list) { if (r.selectorText) { if (!props.some(p => r.style.getPropertyValue(p))) { if (r.cssRules?.length) go(r.cssRules); continue; } for (const s of parts(r.selectorText)) { let hit; try { hit = e.matches(s); } catch { hit = false; } if (hit) { top = Math.max(top, weight(s)); must ||= props.some(p => r.style.getPropertyPriority(p)); } } } if (r.cssRules?.length && (!r.media || matchMedia(r.media.mediaText).matches)) go(r.cssRules); } };
  for (const sh of document.styleSheets) { if (OURS.includes(sh.ownerNode?.id) || sh.media.length && !matchMedia(sh.media.mediaText).matches) continue; try { go(sh.cssRules); } catch { /* a sheet from another site */ } } return { top, must };
}
/** The person's selector, made just strong enough to win against the page's own rules. */
function winning(e, sel, props) {
  const { top, must } = strongest(e, props); let up = e.parentElement, s = sel; while (weight(s) < top && up && up !== document.documentElement) { const p = up === document.body ? 'body' : up.id && !/\d{3,}|:/.test(up.id) ? '#' + CSS.escape(up.id) : up.localName + [...up.classList].slice(0, 2).map(c => '.' + CSS.escape(c)).join(''), next = sel.includes(' > ') || s !== sel ? `${p} ${s}` : `${p} ${sel}`; try { if (e.matches(next)) s = next; } catch { break; } up = up.parentElement; }
  const last = /[.#][\w\\-]+$/.exec(s)?.[0]; while (weight(s) < top && last && weight(s) + weight(last) < 9e5) s += last;
  for (let n = 0, next; weight(s) < top && n < 9 && (next = stronger(e, s)); n++) s = next; return { sel: s, must };
}
/** A wide rule can catch elements it wasn't meant for. The narrower rule has to win, and what's caught by accident keeps its own value. */
function apartFrom(rules) {
  const hits = s => { try { return all(s).filter(e => !e.closest('#matte-ui')); } catch { return []; } }, said = r => r.change.filter(c => !c.inherited), of = e => rules.find(r => r.els.has(e));
  // A selector that also catches its lookalikes, like the switches that are off next to the ones that are on. The page's own rules know the difference. If they don't, the bigger half keeps the plain selector and the rest is found by its place
  const narrow = (els, sel, rest, props) => { const e = els[0], own = owns(e).filter(s => { const on = new Set(hits(s)); return els.every(x => on.has(x)) && !rest.some(x => on.has(x)); }).sort((a, b) => a.length - b.length)[0]; return own ? winning(e, own, props).sel : `${sel}:where(${els.map(place).join(', ')})`; }, propsOf = r => said(r).map(c => LONGHANDS[c.p] || c.p);
  for (const r of [...rules].sort((a, b) => b.els.size - a.els.size)) {
    const els = [...r.els], name = selector(els[0]), rest = hits(r.sel).filter(e => !r.els.has(e) && selector(e) === name); if (!rest.length) continue;
    const sel = narrow(els, r.sel, rest, propsOf(r)); if (!sel.includes(':where(') || els.length < rest.length || rest.some(e => (of(e)?.sel || '') === r.sel && of(e).els.size === els.length)) r.sel = sel;
  }
  const wide = rules.map(r => ({ r, on: hits(r.sel) })).sort((a, b) => b.on.length - a.on.length);
  for (const { r } of wide) for (const e of hits(r.sel)) {
    if (r.els.has(e) || !said(r).length) continue; let o = of(e); const s = style(e);
    for (const c of said(r)) { const p = LONG[c.p.replace(/-(.)/g, (_, x) => x.toUpperCase())] || c.p.replace(/-(.)/g, (_, x) => x.toUpperCase()), mine = o?.change.find(x => x.p === c.p); if (mine) { mine.inherited = false; continue; } if (matches(c.p, c.measured, s[p])) continue; if (p === 'borderTopColor' && !s.lines || p === 'gap' && !s.gap) continue; if (!o) { const plain = selector(e), rest = hits(plain).filter(x => x !== e && of(x)); rules.push(o = { els: new Set([e]), sel: rest.length ? narrow([e], plain, rest, [c.p]) : plain, role: 'text', count: 1, area: 1, at: where(e), change: [] }); } o.change.push({ p: c.p, from: s[p], to: s[p], measured: s[p] }); }
    if (o && said(o).length) for (let n = 0; weight(o.sel) <= weight(r.sel) && n < 6; n++) { const last = /[.#][\w\\-]+$/.exec(o.sel)?.[0], next = last && last[0] === '.' ? o.sel + last : stronger([...o.els][0], o.sel); if (!next) break; o.sel = next; }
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
    seen.groups.forEach((g, i) => { if (g.s.only) return; const r = rows.find(r => r.i === i); for (const [from, p] of see) if (g.s[from] && same(parse(g.s[from]), was)) to.add(r?.out[p] || 'stays'); }); const one = [...to]; if (one.length === 1 && one[0] !== 'stays') out.push({ name, on, from: v, to: one[0] });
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
// ---------- another layout for one part ----------
/** scrollIntoView would also scroll the strip that the small page sits in. */
const centre = e => { const b = e.getBoundingClientRect(); scrollTo({ top: scrollY + b.top - Math.max(0, (innerHeight - b.height) / 2), behavior: 'instant' }); };
/** Puts the layouts on the page: each is a part (`at`) and an arrangement (`o`) from arrange.mjs. */
const wearLays = list => { all('[data-lay]').forEach(e => e.removeAttribute('data-lay')); layer('matte-lay').textContent = list.map((l, i) => { const e = at(l.at); if (!e) return ''; e.setAttribute('data-lay', i); return ARRANGE.code(l.o, `[data-lay="${i}"]${FIRM}`, { must: true }); }).join('\n'); };
/** Everything a layout says something about: the part, what's in it, and what's in that. */
const touched = (e, o) => [e, ...ARRANGE.kids(e), ...(o.deep || o.big ? ARRANGE.kids(e).flatMap(k => [...k.children]) : [])], told = o => [...new Set([o.on, o.each, ...Object.values(o.nth), ...Object.values(o.deep || {}), ...Object.values(o.more || {}), ...Object.values(o.big || {})].flatMap(Object.keys))];
/** A selector for this element and no other. */
function only(e) {
  const one = s => { try { const h = all(s).filter(x => !x.closest('#matte-ui')); return h.length === 1 && h[0] === e; } catch { return false; } }, name = selector(e); if (one(name)) return name;
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) for (const s of [`${selector(p)} > ${name}`, `${selector(p)} ${name}`]) if (one(s)) return s;
  return owns(e).find(one) || `${name}:where(${place(e)})`;
}
/** Where the things in a part stand, next to each other and to the part, so the finished page can be compared. */
const spots = e => { const p = e.getBoundingClientRect(), b = ARRANGE.kids(e).map(k => k.getBoundingClientRect()); return b.map((k, i) => [(k.left - p.left) / p.width, k.width / p.width, i ? Math.abs(k.top - b[i - 1].top) < 9 ? 0 : Math.sign(k.top - b[i - 1].top) : 0]); };
// ---------- what's wrong with the page, and the fix ----------
/** The colours as an eye sees them: how far the text is from what's behind it, and a readable colour for it. */
const TOOLS = { eye, contrast: (e, fill) => { const back = toRgb(eye(e).back); return fill ? e.parentElement ? ratio(back, toRgb(eye(e.parentElement).back)) : 21 : ratio(over(parse(rgb(getComputedStyle(e).color)), back), back); }, deepen: (e, box, least) => { const back = toRgb(eye(e).back), word = parse(rgb(getComputedStyle(e).color)), c = toLch(back); if (toLch(word).l < .85 || c.c < .05 || ratio(word, back) < 2.2) return null; for (let a = .04; a < .45; a += .03) { const to = { r: back.r * (1 - a), g: back.g * (1 - a), b: back.b * (1 - a), a: 1 }; if (ratio(word, to) >= least) { const s = getComputedStyle(box); return /gradient/.test(s.backgroundImage) ? { 'background-image': `linear-gradient(rgba(0, 0, 0, ${a.toFixed(2)}), rgba(0, 0, 0, ${a.toFixed(2)})), ${s.backgroundImage}` } : { 'background-color': css({ r: Math.round(to.r), g: Math.round(to.g), b: Math.round(to.b), a: 1 }) }; } } return null; }, ink: (e, least, from) => css(readable(from ? toRgb(eye(from).back) : { ...over(parse(rgb(getComputedStyle(e).color)), toRgb(eye(e).back)), a: 1 }, toRgb(eye(e).back), least)) };
/** Puts fixes on the page. A fix is a list of places (`at`) with CSS. */
const wearFixes = list => { all('[data-fix]').forEach(e => e.removeAttribute('data-fix')); const names = new Map(), rules = []; for (const f of list) for (const { at: path, css } of f.fix) { const e = at(path); if (!e) continue; const k = JSON.stringify(css) + (f.phone ? 'phone' : f.roomy ? 'roomy' : ''); if (!names.has(k)) { const n = 'f' + names.size, r = `[data-fix~="${n}"]${FIRM}{${Object.entries(css).map(([p, v]) => `${p}:${v} !important`).join(';')}}`; names.set(k, n); rules.push(f.phone ? `@media (max-width:640px){${r}}` : f.roomy ? `@media (min-width:641px){${r}}` : r); } e.setAttribute('data-fix', [e.getAttribute('data-fix'), names.get(k)].filter(Boolean).join(' ')); } layer('matte-fix').textContent = rules.join('\n'); };
/** What's wrong with the page as it is now, look and layout included. A fix that would break something isn't offered. */
const dropped = [], findFaults = () => {
  dropped.length = 0;
  const good = []; for (let n = 0; n < 3; n++) {      // a bigger text can become a line that's too long, so it looks again at what it fixed
    wearFixes(good); settle(); const more = [...unslop(TOOLS), ...FAULTS.faults(TOOLS)].map(f => ({ ...f, fix: f.fix.map(x => ({ at: where(x.e), css: x.css })) })).map(f => {
      const bad = fix => ARRANGE.breaks(document.body, () => wearFixes([...good, { ...f, fix }]), () => wearFixes(good)), why = bad(f.fix); if (!why) return f; dropped.push(`${f.id}: ${why}`); if (f.fix.length < 2 || f.fix.length > 30) return null;      // one bad place shouldn't cost the others their fix
      const fine = []; for (const x of f.fix) if (!bad([...fine, x])) fine.push(x); return fine.length ? { ...f, fix: fine } : null;
    }).filter(Boolean); if (!more.length) break;
    for (const f of more) { const had = good.find(g => g.id === f.id); if (!had) good.push(f); else for (const x of f.fix) { const same = had.fix.find(y => y.at.join() === x.at.join()); same ? Object.assign(same.css, x.css) : had.fix.push(x); } }
  } wearFixes([]); return good;
};
/** The rule for these places, on the page's own selectors, strong enough to win. */
const win = (els, sel, props, rules) => { const e = els[0], found = els.slice(0, 60).map(x => strongest(x, props)), wins = rules.filter(r => { try { return els.some(x => x.matches(r.sel)); } catch { return false; } }), top = Math.max(0, ...found.map(f => f.top), ...wins.map(r => weight(r.sel))), last = /[.#][\w\\-]+$/.exec(sel)?.[0]; for (let n = 0, next; weight(sel) < top && n < 9 && (next = last && last[0] === '.' ? sel + last : stronger(e, sel)); n++) sel = next; return { sel, must: found.some(f => f.must) || wins.some(r => r.change?.some(c => c.must)) || els.some(x => props.some(p => x.style.getPropertyValue(p))) }; };
/** The fixes as finished CSS, and what every place measures with them on. */
const mended = (list, rules) => list.map(f => {
  const by = new Map(), out = [], now = []; for (const { at: path, css } of f.fix) { const e = at(path); if (!e) continue; const k = JSON.stringify(css); by.set(k, [...(by.get(k) || []), e]); const s = getComputedStyle(e); if (!f.phone && now.length < 40) now.push({ at: path, sel: only(e), is: Object.fromEntries(Object.keys(css).filter(p => p !== 'padding' && p !== 'border-color' && p !== 'gap').map(p => [p, s.getPropertyValue(p)])) }); }
  for (const [k, els] of by) { const css = JSON.parse(k), left = new Set(els), sels = []; for (const e of els) { if (!left.has(e)) continue; const s = selector(e); let on = []; try { on = all(s).filter(x => !x.closest('#matte-ui')); } catch { /* not a selector */ } const w = on.length && on.every(x => els.includes(x)) ? win(on, s, Object.keys(css), rules) : win([e], only(e), Object.keys(css), rules); (on.length && on.every(x => els.includes(x)) ? on : [e]).forEach(x => left.delete(x)); sels.push(w); }
    const must = sels.some(s => s.must); out.push(`${sels.map(s => s.sel).join(', ')} { ${Object.entries(css).map(([p, v]) => `${p}: ${v}${must ? ' !important' : ''}`).join('; ')} }`); }
  return { id: f.id, name: f.name, mine: f.mine, css: f.phone || f.roomy ? `@media (${f.phone ? 'max-width: 640' : 'min-width: 641'}px) {\n${out.map(l => '  ' + l).join('\n')}\n}` : out.join('\n'), now };
});
const measureFixes = fixes => { const off = []; let good = 0; for (const f of fixes) for (const n of f.now) { let e = at(n.at); try { e = e && e.matches(n.sel) ? e : $(n.sel); } catch { /* keep the place */ } if (!e) { off.push({ sel: n.sel, p: 'element', want: 'on the page', got: 'not found' }); continue; } const s = getComputedStyle(e); for (const [p, v] of Object.entries(n.is)) matches(p, v, s.getPropertyValue(p)) ? good++ : off.push({ sel: n.sel, p, want: v, got: s.getPropertyValue(p) }); } return { good, off }; };
/** The layouts as finished CSS, strong enough to win against the page and against the look that comes with them. */
const laid = (lays, rules) => lays.map(({ at: path, o }) => {
  const e = at(path), { sel, must } = win(touched(e, o), only(e), told(o), rules);
  return { name: o.name, sel, at: path, from: o.from, css: ARRANGE.code(o, sel, { must }), spots: spots(e) };
});
/** Does the finished page stand the way they picked it? */
function measureLays(lays) {
  const off = []; let good = 0; for (const l of lays) { let e; try { e = $(l.sel) || at(l.at); } catch { e = at(l.at); } if (innerWidth < l.from) continue; const is = e ? spots(e) : [], right = is.length === l.spots.length && is.every((s, i) => Math.abs(s[0] - l.spots[i][0]) < .03 && Math.abs(s[1] - l.spots[i][1]) < .03 && s[2] === l.spots[i][2]); right ? good++ : off.push({ sel: l.sel, p: 'layout', want: `"${l.name}"`, got: e ? 'arranged differently' : 'not found' }); }
  return { good, off };
}
const send = (path, body) => fetch(`/__matte/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-matte': CFG.token }, body: JSON.stringify(body) }).then(r => r.json());

// ---------- what you see ----------
async function listen() { for (;;) { try { const r = await fetch('/__matte/next', { headers: { 'x-matte': CFG.token } }).then(r => r.json()); if (r.design) window.__matteMail?.(r); if (r.reload) { location.href = r.page || location.href; if (!r.page || r.page === location.pathname) location.reload(); return; } if (r.quit) return; } catch { await new Promise(r => setTimeout(r, 2000)); } } }
/** A tab in the background never gets a frame, so it can't be the only thing to wait for: the check runs while the person is back in their editor. */
async function start() {
  await document.fonts?.ready; await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 60)); setTimeout(r, 1000); }); settle();
  if (CFG.check && THUMB == null) { const m = measure(CFG.check), l = measureLays(CFG.lays || []), f = measureFixes(CFG.fixes || []), t = [...new Set((CFG.fonts || []).map(famOf))].filter(n => ![...document.fonts].some(f => f.family.replace(/["']/g, '') === n)).map(n => ({ sel: 'the page', p: 'typeface', want: `${n} loaded`, got: 'missing' })); await send('measured', { good: m.good + l.good + f.good, off: [...t, ...l.off, ...f.off, ...m.off] }); listen(); return; }
  if (CFG.picked) { listen(); return; } plain = new Map(every().map(e => [e, style(e)])); tag(); sort();      // before any look touches the page
  if (THUMB == null) { if (CFG.brief) send('facts', facts()); ui(); listen(); return; }
  CFG.looks = [ASIS]; document.documentElement.style.scrollbarWidth = 'none';
  window.__matteSet = async (look, tuned, fonts) => { const lost = await faces(fonts); putLook(look, tuned, true); settle(); return lost; }; window.__matteKeep = name => { kept[name] = survey(); }; window.__matteVerdict = verdict; window.__mattePicture = (tall, most) => { scrollTo(0, 0); return PICTURE([], { t: 0, b: tall }, most); }; window.__matteDim = () => { const l = [...survey().out.values()].filter(x => x.clear != null && !x.off); return l.filter(x => x.clear < (x.size >= 24 ? 3 : 4.5)).length / Math.max(1, l.length); }; window.__matteOff = () => unslop(TOOLS).length + FAULTS.faults(TOOLS).length; window.__matteFirm = firmed;
  window.__matteLays = (lays, path) => { wearLays(lays); if (!path) { scrollTo(0, 0); return null; } const e = at(path); for (const x of document.body.querySelectorAll('*')) if (getComputedStyle(x).position === 'fixed' && !x.contains(e) && !e.contains(x)) x.style.setProperty('visibility', 'hidden', 'important'); centre(e); return e.getBoundingClientRect(); }; window.__matteFixes = list => wearFixes(list);
  window.__matteNarrow = (list, with_) => { const wide = l => { wearFixes(l); return document.documentElement.scrollWidth; }, was = Math.max(innerWidth, wide(with_)) + 1, out = list.filter(f => wide([...with_, f]) > was).map(f => f.id); wearFixes([]); return out; }; window.__mattePhone = () => { settle(); const f = FAULTS.toowide(); return f && f.good ? { ...f, fix: f.fix.map(x => ({ at: where(x.e), css: x.css })) } : null; };
  window.__matteTry = (path, lays, list) => { wearLays(lays); settle(); const e = at(path); list ||= ARRANGE.ideas(e); return { list, tried: ARRANGE.trial(e, list, layer('matte-lay')) }; };
}
/** A picked look in a few knobs, so the same words can bring it back on another page. */
function essence() {
  const g = seen.groups, big = f => g.filter(f).sort((a, b) => b.area - a.area)[0]?.s, is = whatItIs(), card = big(x => x.s.card), head = big(x => x.role === 'heading'), text = big(x => x.role === 'text'), face = s => { const f = (s?.fontFamily || '').toLowerCase(); return /mono|consol|courier/.test(f) ? 'mono' : /georgia|times|palatino|garamond|playfair|(^|[^-])serif/.test(f.replace(/sans-serif/g, '')) ? 'serif' : /rounded|nunito|quicksand|fredoka/.test(f) ? 'round' : 'sans'; }, hex = c => css({ ...toRgb(c), a: 1 }), r = card && Math.min(32, parseFloat(card.borderTopLeftRadius) || 0);
  const bg = card && parse(card.backgroundColor); return { page: hex(is.bg), ink: hex(is.ink), ...(is.main ? { main: hex(is.main) } : {}), ...(bg?.a > .5 ? { card: css({ ...bg, a: 1 }) } : {}), ...(r != null ? { round: r } : {}), ...(card ? { shadow: card.boxShadow === 'none' ? 'none' : 'soft' } : {}), font: face(head), text: face(text) };
}
/** Which part everything is on the page as it was, once: a look is measured by what became of each part. */
let sorted; const sort = () => sorted ||= (() => { const s = read(), had = seen; seen = s; const mode = whatItIs(); seen = had; const at = new Map(); for (const g of s.groups) { let p = g.els[0].parentElement; while (p && !at.has(p)) p = p.parentElement; const was = p ? at.get(p) : s.page, bg = parse(g.s.backgroundColor) , now = bg?.a ? over(bg, was) : g.s.fill || was; g.els.forEach(e => at.set(e, now)); if (!g.s.only) Object.assign(g, partOf({ ...g.s, was }, g.role, mode)); } return s.groups; })();
/** Where the page stands right now, look and sliders included: what the steering goes on from. */
function stands() {
  const by = sort(); settle(); const had = seen; seen = read(); const e = essence(), is = whatItIs(); seen = had; const mean = (key, name, f) => { const all_ = by.filter(g => g[key] === name).map(g => [f(g.els[0]), g.area]).filter(([v]) => v != null).sort((a, b) => b[1] - a[1]); return all_[0]?.[0]; };
  const fill = e => eye(e).back, ink = e => eye(e).ink, cards = by.filter(g => g.part === 'card' && g.role === 'surface' && g.s.card), size = f => { const v = cards.flatMap(g => g.els.map(f)).sort((a, b) => a - b); return v[v.length >> 1] ?? 0; }, st = (e, p) => parseFloat(getComputedStyle(e)[p]) || 0, shade = cards[0] ? num(getComputedStyle(cards[0].els[0]).boxShadow.replace(/rgba?\([^)]*\)/g, '')) : [], ground = getComputedStyle(document.body).backgroundImage, head = by.find(g => g.role === 'heading');
  const rooms = by.filter(g => /surface|layout/.test(g.role)).map(g => [st(g.els[0], 'paddingTop'), g.els.reduce((t, e) => t + Math.sqrt(e.offsetWidth * e.offsetHeight || 1), 0)]);
  const hard = shade.length > 2 && !shade[2] && !!shade[0], page = fill(document.body), out = { page, card: mean('part', 'card', fill), band: mean('part', 'band', fill), block: mean('part', 'block', fill), main: mean('part', 'main', fill), ink: mean('tone', 'ink', ink) || is.ink, soft: mean('tone', 'soft', ink), link: mean('tone', 'link', ink), line: mean('part', 'card', e => { const s = style(e); return s.lines ? toLch(over(parse(s.line), toRgb(fill(e)))) : null; }) };
  return { ...out, card: out.card || page, main: out.main || out.link || is.main || out.ink, round: size(e => st(e, 'borderTopLeftRadius')), border: size(e => Math.min(...['Top', 'Right', 'Bottom', 'Left'].map(d => st(e, `border${d}Width`)))), depth: depthOf(Math.max(0, ...shade.map(Math.abs)), !!hard), hard, rooms, worn, head: head ? st(head.els[0], 'fontSize') : 0, bold: head ? st(head.els[0], 'fontWeight') : 0, font: e.font, text: e.text, wash: /repeating/.test(ground) ? 'lines' : /radial/.test(ground) ? 'glow' : /gradient/.test(ground) ? 'fade' : 'none' };
}
/** What an eye sees of one element, for the tests: its background with everything behind it, its text, shadow, corners, lines and room. */
/** The colour an element's gradients add up to, or null. The same one is only worked out once. */
const woven = new Map(), pattern = (e, s) => { if (!/gradient/.test(s.backgroundImage)) return null; const key = [s.backgroundImage, s.backgroundSize, e.offsetWidth >> 3, e.offsetHeight >> 3].join('|'); if (!woven.has(key)) woven.set(key, average(colours(s.backgroundImage), s.backgroundSize, e.offsetWidth, e.offsetHeight)); return woven.get(key); };
function eye(e) {
  const s = style(e), stack = []; for (let p = e; p; p = p.parentElement) { const x = getComputedStyle(p), c = parse(rgb(x.backgroundColor)), g = pattern(p, x); if (g?.a) stack.push(g); stack.push(c); }
  const back = stack.reverse().reduce((u, c) => c && c.a ? over(c, u) : u, { r: 255, g: 255, b: 255, a: 1 }), text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()), box = e.getBoundingClientRect(), lined = s.borderTopStyle !== 'none' ? parseFloat(s.borderTopWidth) : 0, n = s.boxShadow === 'none' ? [0] : num(s.boxShadow.replace(/rgba?\([^)]*\)/g, '')), a = Math.max(0, ...[...s.boxShadow.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0]).a)), f = s.fontFamily.toLowerCase();
  return { back: toLch(back), ink: text && toLch(over(parse(s.color), back)), shadow: Math.max(...n.map(Math.abs)) * Math.min(1, a * 4), round: Math.min(parseFloat(s.borderTopLeftRadius) || 0, box.height / 2), line: lined, room: parseFloat(s.padding) || 0, size: parseFloat(s.fontSize), weight: +s.fontWeight, font: /mono|consol|courier/.test(f) ? 'mono' : /georgia|times|palatino|charter|garamond|playfair|(^|[^-])serif/.test(f.replace(/sans-serif/g, '')) ? 'serif' : /rounded|nunito|quicksand|comic|fredoka/.test(f) ? 'round' : 'sans', shine: /gradient/.test(s.backgroundImage), heavy: Math.sqrt(Math.max(1, box.width * box.height)) };
}
window.__matteDebug = { sorted: () => sort().map(g => ({ part: g.part, color: g.s.color, sel: g.sel })), stands, read, eye, settle, off: () => { bare(); base = ''; settle(); }, tag, wear, spec, measure, knobs: (id, s, t) => knobs(typeof id === 'string' ? LOOKS[id].k : id, s, t) };
if (!window.__matteOn) { window.__matteOn = true; document.readyState === 'complete' ? start() : addEventListener('load', start); }
