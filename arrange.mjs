// Other ways to arrange one part of the page, worked out from what is in it. No AI is asked, and what breaks on this page is never shown.
const box = e => e.getBoundingClientRect(), px = v => parseFloat(v) || 0, SKIP = /^(script|style|template|noscript|br|link)$/, MEDIA = /^(img|video|canvas|svg|iframe|picture)$/, WHOLE = 'svg,table,select,p,h1,h2,h3,h4,h5,h6,button,label,pre';
/** What takes up room in it, one level down. */
export const kids = e => [...e.children].filter(x => { if (SKIP.test(x.localName) || x.id.startsWith('matte')) return false; const s = getComputedStyle(x), b = box(x); return !/absolute|fixed/.test(s.position) && b.width > 3 && b.height > 3; });
const words = e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()), nth = x => [...x.parentElement.children].filter(y => !y.id.startsWith('matte')).indexOf(x) + 1;
/** Can this be arranged differently? Two things or more, each with room of its own. */
export const fits = e => { if (!e || e === document.body || e === document.documentElement || e.closest(WHOLE) || words(e)) return false; const b = box(e), k = kids(e); return k.length > 1 && k.length < 40 && b.width >= 200 && b.height >= 28 && b.height < innerHeight * 3 && k.every(x => !/^inline$/.test(getComputedStyle(x).display)); };
/** The smallest part around `e` that can be. */
/** The part they mean when they click here. One card of a row means the row: a layout for a single card would make it the odd one out. */
export const part = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (fits(x)) { const p = x.parentElement; return p && fits(p) && kind(p) === 'set' ? p : x; } return null; };

const like = (a, b) => a.localName === b.localName && (a.classList.length ? [...a.classList].some(c => b.classList.contains(c)) : !b.classList.length) && Math.abs(a.children.length - b.children.length) < 3;
const rich = e => kids(e).length > 2 && kids(e).every((x, _, all) => like(all[0], x)) || MEDIA.test(e.localName) || !!e.querySelector('table,img,video,canvas,pre') && box(e).height > 120;
/** What kind of thing it is: a line of small things, a set of the same thing, two halves, or a stack of different things. */
export function kind(e) {
  const k = kids(e), b = k.map(box), cards = k.length > 2 && k.every(x => like(k[0], x) && kids(x).length > 1 && x.querySelector('h1,h2,h3,h4,h5,h6,p')); if (cards) return 'set'; const low = b.every(x => x.height < 90); if (low && (k.every(x => box(x).width < 300) && b.every(x => x.top < b[0].bottom) || box(e).height < 110 && b[1].top < b[0].bottom)) return 'line';
  if (k.length > 2 && k.filter(x => like(k[0], x)).length === k.length) return 'set'; return k.length === 2 && !/^H[1-6]$/.test(k[0].tagName) ? 'halves' : 'stack';
}

const cols = (...f) => f.map(x => typeof x === 'number' ? `minmax(0, ${x}fr)` : x).join(' '), GRID = c => ({ display: 'grid', 'grid-template-columns': c, 'grid-template-areas': 'none', 'grid-template-rows': 'none', 'grid-auto-flow': 'row', 'justify-items': 'stretch' }), ROW = { display: 'flex', 'flex-flow': 'row wrap' };
/**
 * Everything that could be tried here: rules for the part itself (`on`), for each thing in it (`each`), for single ones (`nth`) and for what's inside them (`deep`).
 * `any` means it also suits a phone. The best ones come first.
 */
export function ideas(e) {
  const k = kids(e), s = getComputedStyle(e), what = kind(e), out = [], add = (name, see, on, o = {}) => out.push({ name, see, on, each: {}, nth: {}, ...o }), gapNow = /flex|grid/.test(s.display) ? [px(s.rowGap), px(s.columnGap)] : [0, 0], margins = k.map(x => { const c = getComputedStyle(x); return [px(c.marginTop), px(c.marginBottom), px(c.marginLeft), px(c.marginRight)]; });
  const typed = x => { try { return String(x.computedStyleMap().get('width')) !== 'auto'; } catch { return false; } }, most = i => Math.max(0, ...margins.map(m => Math.max(m[i], m[i + 1]))), room = (least, most_ = 48) => Math.min(most_, Math.max(gapNow[1], gapNow[0], most(2), least));
  // In a grid the things stand where the grid puts them, so what placed them before has to go
  const cell = { 'grid-area': 'auto', 'min-width': '0', float: 'none', ...(k.some(x => typed(x) && !MEDIA.test(x.localName)) ? { width: 'auto' } : {}), ...(margins.some(m => m[2] || m[3]) ? { 'margin-left': '0', 'margin-right': '0' } : {}) }, flat = { ...cell, ...(margins.some(m => m[0] || m[1]) ? { 'margin-top': '0', 'margin-bottom': '0' } : {}), 'max-width': 'none' };
  const grid = (c, gap = room(24)) => ({ ...GRID(c), ...(gapNow[0] && gapNow[1] ? {} : { gap: `${Math.round(gap)}px` }) }), n = k.length, first = nth(k[0]), last = nth(k[n - 1]);
  if (what === 'line') {
    const tall = Math.max(...k.map(x => box(x).height)), line = (j, more = {}) => ({ ...ROW, 'justify-content': j, 'align-items': 'center', ...more }), free = { 'margin-left': '0', 'margin-right': '0' }, gap = gapNow[1] ? {} : { gap: `${Math.max(12, Math.round(most(2)))}px` };
    add('All in the middle', 'One line, centred', line('center', gap), { each: free, any: true }); add('Spread out', 'From edge to edge, even room between', line('space-between', gap), { each: free, any: true }); add('To the left', 'Together at the start of the line', line('flex-start', gap), { each: free, any: true });
    if (n === 2) add('Ends swapped', 'What was left is right', line('space-between', { ...gap, 'flex-flow': 'row-reverse wrap' }), { each: free, any: true }); else add('First one alone', 'The rest together on the right', line('flex-start', gap), { each: free, nth: { [first]: { 'margin-right': 'auto' } }, any: true });
    add('Two storeys', 'One below the other, centred', { display: 'flex', 'flex-direction': 'column', 'align-items': 'center', ...(gapNow[0] ? {} : { gap: `${Math.round(Math.max(10, tall * .3))}px` }) }, { each: free, any: true }); add('To the right', 'Together at the end of the line', line('flex-end', gap), { each: free, any: true }); return out;
  }
  if (what === 'set') {
    const wide = n === 4 ? [2, 4, 3] : n % 3 === 0 ? [3, 2, 4] : [2, 3, 4], deep = k.map(x => kids(x)), bodies = deep.every(d => d.length > 1);
    // Three, four, five or six fill a block without a hole. The big one gets bigger words, or it would only be emptier
    const block = { 3: [cols(1.7, 1), 2, 1], 4: [cols(2, 1, 1), 2, 1], 5: [cols(2, 1, 1), 2, 1], 6: ['repeat(3, minmax(0, 1fr))', 2, 2] }[n]; if (block) add('One big, the rest around it', 'The first one gets the most room', grid(block[0]), { each: flat, nth: { [first]: { 'grid-row': `1 / span ${block[1]}`, ...(block[2] > 1 ? { 'grid-column': `1 / span ${block[2]}` } : {}), ...(bodies ? { display: 'flex', 'flex-direction': 'column', 'justify-content': 'space-between' } : {}) }, ...(n === 4 ? { [nth(k[1])]: { 'grid-column': '2 / span 2' } } : {}) }, big: bodies ? Object.fromEntries(deep[0].filter(x => words(x) && !x.matches('a,button')).map(x => [nth(x), { 'font-size': `${Math.round(px(getComputedStyle(x).fontSize) * 1.4)}px` }])) : {} });
    add(`${['', '', 'Two', 'Three', 'Four'][wide[0]]} in a row`, 'All the same size', grid(`repeat(${wide[0]}, minmax(0, 1fr))`), { each: flat });
    if (bodies) { const m = Math.max(...deep.map(d => d.length)), rest = m - 1; if (m < 5) add('A list', 'One per line, everything about it in one row', grid(cols(1), Math.min(12, room(12))), { each: { ...flat, display: 'grid', 'grid-template-columns': cols(...[[1, 2], [1, 1.7, .8], [1, 1.6, .7, .7]][m - 2]), 'grid-template-rows': 'none', 'column-gap': '28px', 'align-items': 'baseline' }, deep: { '*': { 'grid-area': 'auto', 'min-width': '0', 'margin-top': '0', 'margin-bottom': '0' }, ':is(a, button)': { 'justify-self': 'start' } } });
      else add('A list', 'One per line, its name on the left', grid(cols(1), Math.min(16, room(12))), { each: { ...flat, display: 'grid', 'grid-template-columns': cols(1, 2), 'column-gap': '32px', 'align-items': 'start', ...(rest > 1 ? { 'grid-template-rows': `repeat(${rest - 1}, auto) 1fr` } : {}) }, deep: { '*': { 'grid-column': '2', 'min-width': '0' }, ':first-child': { 'grid-column': '1', 'grid-row': `1 / span ${rest}` } } }); }
    if (n > 3 && n < 8) add('First one on top', 'It runs across, the others share a line', grid(`repeat(${n - 1 > 4 ? 3 : n - 1}, minmax(0, 1fr))`), { each: flat, nth: { [first]: { 'grid-column': '1 / -1' } } });
    add('Sideways', 'One line you swipe through', { display: 'flex', 'flex-flow': 'row nowrap', 'overflow-x': 'auto', 'scroll-snap-type': 'x proximity', 'scroll-padding-left': s.paddingLeft, ...(gapNow[1] ? {} : { gap: `${Math.round(room(20))}px` }) }, { each: { ...flat, flex: '0 0 max(38%, min(78%, 20rem))', 'scroll-snap-align': 'start' }, any: true, scrolls: true });
    add('Staggered', 'Every second one hangs lower', grid(`repeat(${n < 5 ? n : 3}, minmax(0, 1fr))`), { each: flat, more: n < 5 ? { ':nth-child(odd)': { 'margin-bottom': '44px' }, ':nth-child(even)': { 'margin-top': '44px' } } : { ':not(:nth-child(3n + 2))': { 'margin-bottom': '44px' }, ':nth-child(3n + 2)': { 'margin-top': '44px' } } });
    add(`${['', '', 'Two', 'Three', 'Four'][wide[1]]} in a row`, 'All the same size', grid(`repeat(${wide[1]}, minmax(0, 1fr))`), { each: flat }); add('One below the other', 'Each across the whole width', grid(cols(1)), { each: flat });
    if (n > 6) add(`${['', '', 'Two', 'Three', 'Four'][wide[2]]} in a row`, 'All the same size', grid(`repeat(${wide[2]}, minmax(0, 1fr))`), { each: flat }); return out;
  }
  if (what === 'halves') {
    const twins = like(k[0], k[1]), side = (c, turned, see, name) => twins && turned || add(name, see, { ...grid(c, room(twins ? 24 : 36, 72)), 'align-items': twins ? 'stretch' : 'center' }, { each: flat, nth: turned ? { [first]: { order: '2' } } : {} });
    side(cols(1, 1), true, 'Side by side, what came first is on the right', 'Swapped halves'); side(cols(1, 1), false, 'Side by side, the same width', 'Two halves'); side(cols(1.7, 1), false, 'The first one gets more room', 'Wide on the left'); side(cols(1, 1.7), false, 'The second one gets more room', 'Wide on the right');
    add('One below the other', 'Each across the whole width', grid(cols(1), room(28)), { each: flat }); twins || add('The second one first', 'One below the other, turned around', grid(cols(1), room(28)), { each: flat, nth: { [first]: { order: '2' } } }); side(cols(1, 1.7), true, 'The second one leads, the first is a side note', 'Big one first'); return out;
  }
  const head = Math.max(0, k.findIndex(x => /^H[1-6]$/.test(x.tagName) || x.querySelector(':scope > h1,:scope > h2,:scope > h3'))), big = k.map(rich), end = big.findIndex((b, i) => b && i > head), rest = (end < 0 ? n : end) - head - 1, across = { 'grid-column': '1 / -1' }, spread = c => Object.fromEntries(k.flatMap((x, i) => i < head || i > head + rest ? [[nth(x), c]] : []));
  // A button in a grid would grow as wide as its column
  const press = k.filter(x => x.matches('a,button') || /^inline-/.test(getComputedStyle(x).display)).map(nth), small = nths => { const o = { ...nths }; for (const i of press) o[i] = { ...o[i], 'justify-self': 'start' }; return o; };
  const lines = k.filter(x => /flex/.test(getComputedStyle(x).display) && !/column/.test(getComputedStyle(x).flexDirection)).map(nth), stack = at => /flex|grid/.test(s.display) ? { display: 'flex', 'flex-direction': 'column', 'align-items': at } : {}, off = { 'margin-left': 'auto', 'margin-right': 'auto' };
  let turned = () => {}; if (rest > 0 && head + rest + 1 === n || rest > 0 && end > 0) {
    const pin = i => ({ [nth(k[head])]: { 'grid-column': `${i}`, 'grid-row': `${head + 1} / span ${rest}` } }), rows = head + rest > 1 ? { 'grid-template-rows': `repeat(${head + rest - 1}, auto) 1fr` } : {}, two = { ...GRID(cols(1.15, 1)), ...rows, 'column-gap': `${Math.round(Math.max(gapNow[1], 56))}px`, 'align-items': 'start' };
    add('Headline left, the rest right', 'Two columns, read across', two, { each: { ...cell, 'grid-column': '2' }, nth: small({ ...spread(across), ...pin(1) }) });
    turned = () => add('Headline right, the rest left', 'You read the small words first', { ...two, 'grid-template-columns': cols(1, 1.15) }, { each: { ...cell, 'grid-column': '1' }, nth: small({ ...spread(across), ...pin(2) }) });
  }
  add('In the middle', 'Everything centred', { ...stack('center'), 'text-align': 'center' }, { each: off, nth: Object.fromEntries(lines.map(i => [i, { 'justify-content': 'center' }])), any: true });
  if (n > head + 3 || end > 0) add('Headline as a margin', 'It stands on the left, all the rest runs beside it', { ...GRID(cols(1, 2.4)), 'grid-template-rows': n - head > 2 ? `repeat(${n - 2}, auto) 1fr` : 'none', 'column-gap': `${Math.round(Math.max(gapNow[1], 48))}px`, 'align-items': 'start' }, { each: { ...cell, 'grid-column': '2' }, nth: small({ ...Object.fromEntries(k.slice(0, head).map(x => [nth(x), across])), [nth(k[head])]: { 'grid-column': '1', 'grid-row': `${head + 1} / span ${n - head - 1}` } }) });
  if (n > 1 && !big[n - 1] && box(k[n - 1]).height < 120 && k[n - 1].matches('a,button,form,:has(a,button,input)')) add('Button at the side', 'The text on the left, what to press on the right', { ...GRID(cols(1, 'auto')), 'column-gap': `${Math.round(Math.max(gapNow[1], 40))}px`, 'align-items': 'start' }, { each: { ...cell, 'grid-column': '1' }, nth: { [last]: { 'grid-column': '2', 'grid-row': `1 / span ${n - 1}`, 'align-self': 'center', 'margin-top': '0', 'margin-bottom': '0' } } });
  add('To the left', 'Everything starts at the same edge', { ...stack('flex-start'), 'text-align': 'left' }, { each: { 'margin-left': '0', 'margin-right': '0' }, nth: Object.fromEntries(lines.map(i => [i, { 'justify-content': 'flex-start' }])), any: true });
  if (box(e).width >= 700) add('Pushed to the right', 'A third of the width stays empty', { ...stack('stretch'), 'text-align': 'left' }, { each: { 'margin-left': '33%', 'margin-right': '0' }, nth: Object.fromEntries(k.flatMap((x, i) => big[i] ? [[nth(x), { 'margin-left': '0' }]] : [])) });
  turned(); if (rest > 1 && rest - press.length > 1) add('Headline across, two columns below', 'The rest stands next to each other', { ...GRID(cols(1.2, 1)), 'column-gap': `${Math.round(Math.max(gapNow[1], 48))}px`, 'align-items': 'start' }, { each: cell, nth: small({ ...spread(across), [nth(k[head])]: across }) });
  if (end > 0) add('The big part first', 'Text comes below it', { ...(/flex|grid/.test(s.display) ? {} : { 'row-gap': '24px' }), display: 'grid', 'grid-template-columns': cols(1) }, { each: { ...cell }, nth: small({ [nth(k[end])]: { order: '-1' } }), any: true });
  return out;
}
/** One arrangement as CSS. `sel` is the part, `from` the width it starts at: below that the page keeps its own. */
export function code(o, sel, { must = false, from = o.from } = {}) {
  const rule = (s, d) => Object.keys(d).length ? [`${s} { ${Object.entries(d).map(([p, v]) => `${p}: ${v}${must ? ' !important' : ''}`).join('; ')} }`] : [], out = [...rule(sel, o.on), ...rule(`${sel} > *`, o.each), ...Object.entries(o.deep || {}).flatMap(([s, d]) => rule(`${sel} > * > ${s}`, d)), ...Object.entries(o.more || {}).flatMap(([s, d]) => rule(`${sel} > ${s}`, d)), ...Object.entries(o.nth).flatMap(([i, d]) => rule(`${sel} > :nth-child(${i})`, d)), ...Object.entries(o.big || {}).flatMap(([i, d]) => rule(`${sel} > :first-child > :nth-child(${i})`, d))];
  return from ? `@media (min-width: ${from}px) {\n${out.map(l => '  ' + l).join('\n')}\n}` : out.join('\n');
}

/** Where everything in the part is right now. */
function shot(e) {
  const top = box(e), pad = getComputedStyle(e), left = top.left + px(pad.paddingLeft) - 2, right = top.right - px(pad.paddingRight) + 2, all = [...e.querySelectorAll('*')].filter(x => !SKIP.test(x.localName) && !x.closest('svg svg, svg *')), leaf = all.filter(x => words(x) || MEDIA.test(x.localName) || /^(input|textarea|select)$/.test(x.localName)).slice(0, 220);
  const rows = all.filter(x => { const s = getComputedStyle(x); return /flex/.test(s.display) && s.flexWrap !== 'nowrap' && x.children.length > 1; }).slice(0, 60).map(x => { let n = 0, end = -1e9; for (const c of [...x.children].map(box).filter(c => c.height > 1).sort((a, b) => a.top - b.top)) { if (c.top >= end - 2) n++; end = Math.max(end, c.bottom); } return n; });
  return { rows, wide: document.documentElement.scrollWidth, height: top.height, top, kids: kids(e).map(x => { const b = box(x), in_ = [...x.children].map(box).filter(c => c.height > 1); return { b, full: in_.length ? (Math.max(...in_.map(c => c.bottom)) - Math.min(...in_.map(c => c.top))) / b.height : 1 }; }), slides: e.scrollWidth > e.clientWidth + 8, leaf: leaf.map(x => { const b = box(x), s = getComputedStyle(x); return { x, b, out: b.right > right || b.left < left, cut: x.clientWidth > 0 && x.scrollWidth > x.clientWidth + 2, text: words(x), size: px(s.fontSize), lines: words(x) ? Math.round((b.height - px(s.paddingTop) - px(s.paddingBottom)) / (px(s.lineHeight) || px(s.fontSize) * 1.2)) : 0, press: x.matches('button,input,select') || x.localName === 'a' && px(s.paddingLeft) > 3 }; }) };
}
const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
/** What an arrangement breaks, in a word, or '' if nothing. */
function broken(was, is, o) {
  if (is.wide > was.wide + 1) return 'the page scrolls sideways'; if (is.height > Math.max(was.height * 2.6, was.height + innerHeight * 1.1)) return 'far too long'; if (is.kids.length !== was.kids.length) return 'something is gone'; if (is.kids.some((x, i) => x.full < .38 && x.full < was.kids[i].full * .7)) return 'a big empty box'; if (o.scrolls && !is.slides) return 'nothing to swipe'; if (o.calm && is.rows.some((n, i) => n > was.rows[i])) return 'a row falls apart';
  for (const [i, l] of is.leaf.entries()) { const w = was.leaf[i]; if (!w) return 'something is gone'; if (l.b.width < 2 && w.b.width >= 2) return 'something is gone'; if (l.out && !w.out && !o.scrolls) return 'sticks out'; if (l.cut && !w.cut) return 'cut off'; if (l.press && l.lines > Math.max(1, w.lines)) return 'a button breaks'; if (o.calm && l.text && w.lines === 1 && l.lines > 1 && l.x.textContent.trim().length < 40 && !l.x.matches('h1,h2,h3')) return 'a short line breaks'; if (l.text && l.lines > 3 && l.lines > w.lines && l.b.width / (l.size * .5) < (o.least || 24)) return 'too narrow to read'; if (l.text && l.size > 27 && l.lines > 5 && l.lines > w.lines) return 'the headline falls apart'; if (l.b.height > w.b.height * 2.2 && MEDIA.test(l.x.localName)) return 'a picture blows up'; }
  if (!o.scrolls) for (let i = 0; i < is.leaf.length; i++) for (let j = i + 1; j < is.leaf.length; j++) { const a = is.leaf[i], b = is.leaf[j]; if (cross(a.b, b.b) && !cross(was.leaf[i].b, was.leaf[j].b) && !a.x.contains(b.x) && !b.x.contains(a.x)) return 'things overlap'; }
  return '';
}
/** What a change would break in `e`, or ''. The change is taken back either way. */
export const breaks = (e, change, undo) => { const was = shot(e); change(); const bad = broken(was, shot(e), { least: 13, calm: true }); undo(); return bad; };
/** The look of an arrangement in numbers: where each thing starts and how wide it is, next to the part itself. */
const print = s => s.leaf.slice(0, 60).flatMap(l => [l.b.left - s.top.left, l.b.top - s.top.top, l.b.width]), near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 9);
/** Tries every idea on the page as wide as it is now: what breaks, and what it looks like. */
export function trial(e, list, sheet) {
  const had = sheet.textContent, still = '\n*{transition:none!important}'; sheet.textContent = had + still; const was = shot(e), before = print(was); e.setAttribute('data-try', ''); const out = list.map(o => { sheet.textContent = had + still + '\n' + code(o, '[data-try]:not(#m#m#m#m)', { must: true, from: 0 }); const is = shot(e); return { bad: broken(was, is, o), as: print(is), same: near(before, print(is)) }; }); sheet.textContent = had; e.removeAttribute('data-try'); return out;
}
/** The six to show: whole at every width they're used at, different from what's there and from each other. `at` holds one trial per width, the widest first. */
export function best(list, at, most = 6) {
  const out = []; list.forEach((o, i) => {
    if (at[0].tried[i].bad || at[0].tried[i].same) return; let from = at[0].width; for (const w of at) { if (w.tried[i].bad || w.width < 600 && !o.any) break; from = w.width; } if (from > at[0].width || out.length >= most || out.some(p => near(p.as, at[0].tried[i].as))) return;
    out.push({ ...o, from: from < 600 ? 0 : from, as: at[0].tried[i].as });
  }); return out.map(({ as, ...o }) => o);
}
