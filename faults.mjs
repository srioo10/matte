// Finds what's wrong with a page by measuring it, says it in plain words, and works out the CSS that puts it right. No AI is asked.
const box = e => e.getBoundingClientRect(), px = v => parseFloat(v) || 0, css = getComputedStyle.bind(globalThis), some = (n, one, many = one + 's') => `${n === 1 ? 'One' : ['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][n] || n} ${n === 1 ? one : many}`;
const BUTTON = 'button,[role=button],input[type=submit],input[type=button]', middle = l => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] ?? 0; }, HEAD = /^H[1-6]$/;
/** Everything with words of its own that a person can see. */
function texts() {
  const out = []; for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('#matte-ui,script,style,svg,noscript,template,[hidden]') || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const b = box(e), s = css(e); if (b.width < 3 || b.height < 3 || s.visibility !== 'visible' || +s.opacity < .3 || /inset\(50|rect\(0/.test(s.clipPath + s.clip) || b.right < 0 || b.bottom + scrollY < 0) continue;
    const size = px(s.fontSize), line = px(s.lineHeight) || size * 1.2, inner = b.height - px(s.paddingTop) - px(s.paddingBottom); out.push({ e, b, s, size, line, lines: Math.max(1, Math.round(inner / line)), long: e.textContent.replace(/\s+/g, ' ').trim().length, block: !/^inline/.test(s.display), head: HEAD.test(e.tagName), button: e.closest(BUTTON) || e.localName === 'a' && filled(e) ? e.closest(BUTTON) || e : null, code: /mono|consol|courier/i.test(s.fontFamily.split(',')[0]) || !!e.closest('pre,code') });
  } return out;
}
const solid = c => { const m = /rgba?\(([^)]+)\)/.exec(c); return m ? +(m[1].split(/[, /]+/)[3] ?? 1) > .04 : c !== 'transparent'; }, filled = (e, s = css(e)) => solid(s.backgroundColor) || /gradient/.test(s.backgroundImage), framed = s => px(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && solid(s.borderTopColor) || s.boxShadow !== 'none';
const flow = e => [...e.children].filter(x => { const s = css(x), b = box(x); return !/absolute|fixed/.test(s.position) && s.display !== 'none' && b.width > 2 && b.height > 2 && !x.id.startsWith('matte'); });

/**
 * Each fault: what's wrong (`name`), how much of it and what was done (`see`), and the fix as a list of places and CSS.
 * `tools` come from the page's own reader: `eye` sees the colours behind an element, `ink` finds a readable one.
 */
export function faults({ eye, ink, contrast, deepen }) {
  const out = [], all = texts(), add = (id, name, see, fix) => { if (fix.length) out.push({ id, name, see: typeof see === 'function' ? see(new Set(fix.map(f => f.e)).size) : see, fix }); }, reading = all.filter(t => !t.head && !t.button && !t.code), body = middle(reading.filter(t => t.long > 30).flatMap(t => Array(Math.min(9, 1 + (t.long >> 6))).fill(t.size))) || middle(reading.map(t => t.size)) || 16;
  // 1. Words too pale for what's behind them. 4.5 to 1, and 3 to 1 for big ones, as in the web's own rules
  add('pale', 'Hard to read', n => `${some(n, 'text')} too pale for the background. Made stronger.`, all.flatMap(t => { if (t.e.closest(':disabled,[aria-disabled=true]')) return []; for (let p = t.e; p; p = p.parentElement) if (/url\(/.test(css(p).backgroundImage)) return []; const need = t.size >= 24 || t.size >= 18.6 && +t.s.fontWeight >= 700 ? 3 : 4.5, is = contrast(t.e); if (is == null || is >= need - .05) return []; 
    // Light words on a coloured button: a deeper button keeps its character, dark words wouldn't
    let own = t.e; while (own && !filled(own)) own = own.parentElement; const deep = own && own !== document.body && own.textContent.trim().length < 60 && deepen(t.e, own, need + .1); if (deep) return [{ e: own, css: deep }];
    const to = ink(t.e, need + .15); return to ? [{ e: t.e, css: { color: to } }] : []; }));
  // 2. Too small to read without leaning in
  add('small', 'Too small', n => `${some(n, 'text')} you have to lean in for. Made bigger.`, reading.filter(t => t.long >= 45 && t.size < 13.9 || t.size < 10.9).map(t => ({ e: t.e, css: { 'font-size': t.long >= 45 ? '15px' : '12px' } })));
  // 3. Lines so long that the eye loses its place
  add('wide', 'Lines too long', n => `${some(n, 'text')} where the eye loses its line. Made narrower.`, reading.filter(t => t.block && t.lines > 1 && t.long > 140 && (t.b.width - px(t.s.paddingLeft) - px(t.s.paddingRight)) / (t.size * .49) > 92 && !t.e.closest('td,th')).map(t => ({ e: t.e, css: { 'max-width': '68ch' } })));
  // 4. Lines on top of each other, or a headline that falls apart
  add('tight', 'Lines too close or too far', n => `${some(n, 'text')} with the wrong room between the lines.`, all.filter(t => t.block && !t.button && !t.code && (t.size < 24 ? t.lines > 2 && t.line / t.size < 1.36 : t.lines > 1 && t.size >= 30 && t.line / t.size > 1.42)).map(t => ({ e: t.e, css: { 'line-height': t.size < 24 ? '1.55' : '1.15' } })));
  // 5. Words that touch the edge of their box
  const boxes = [...document.body.querySelectorAll('*')].filter(e => { if (e.closest('#matte-ui,svg,pre,td,th,table') || e.matches(BUTTON + ',input,select,textarea,a,code,span,mark,li,option,label,img,video,iframe,canvas')) return false; const s = css(e), b = box(e); return b.width > 130 && b.height > 44 && b.width < innerWidth * .97 && !/^inline$/.test(s.display) && (framed(s) || filled(e, s) && !same(e, eye)); });
  add('crowded', 'Too crowded', n => `${some(n, 'box', 'boxes')} with words right at the edge. Given some air.`, boxes.flatMap(e => { const b = box(e), s = css(e), t = all.filter(t => e.contains(t.e) && e !== t.e || t.e === e); if (!t.length) return []; const left = Math.min(...t.map(x => x.b.left + px(x.s.paddingLeft))) - b.left - px(s.borderLeftWidth), top = Math.min(...t.map(x => x.b.top + px(x.s.paddingTop))) - b.top - px(s.borderTopWidth); return left > -1 && left < 8 && top < 24 && !e.querySelector(':scope > img:first-child') ? [{ e, css: { padding: '18px 20px' } }] : []; }));
  // 6. Buttons too small to hit
  const presses = [...document.body.querySelectorAll(BUTTON + ',a')].filter(e => !e.closest('#matte-ui') && (e.localName !== 'a' || filled(e) && px(css(e).paddingLeft) > 3) && box(e).width > 3 && box(e).height > 3 && e.textContent.trim().length + (e.value || '').length > 1);
  add('tiny', 'Hard to hit', n => `${some(n, 'button')} too small for a finger. Made taller.`, presses.filter(e => box(e).height < 29 && box(e).width > 30).map(e => { const s = css(e), line = box(e).height - px(s.paddingTop) - px(s.paddingBottom) - px(s.borderTopWidth) * 2, y = Math.max(6, Math.round((38 - line) / 2)); return { e, css: { padding: `${y}px ${Math.max(14, Math.round(px(s.paddingLeft)))}px`, ...(s.display === 'inline' ? { display: 'inline-block' } : {}) } }; }));
  // 7. Two buttons side by side that shout equally loud
  const loud = new Map(); for (const e of presses) { const s = css(e), k = s.backgroundColor + s.backgroundImage; if (!filled(e, s) || box(e).width < 60 || e.closest('[role=tablist],[role=radiogroup],nav') || contrast(e, true) < 1.6) continue; const l = loud.get(e.parentElement) || []; l.push([e, k]); loud.set(e.parentElement, l); }
  add('loud', 'Two buttons compete', () => "You can't tell which one matters. The first one leads now.", [...loud.values()].flatMap(l => l.length > 1 && l.length < 4 && l.every(([, k]) => k === l[0][1]) ? l.slice(1).map(([e]) => { const to = ink(e.parentElement, 4.6, e); return { e, css: { 'background-color': 'transparent', 'background-image': 'none', color: to, 'box-shadow': 'inset 0 0 0 1.5px currentColor', 'border-color': 'transparent' } }; }) : []));
  // 8. A headline closer to what's above it than to what it's about
  add('adrift', 'Headline adrift', n => `${some(n, 'headline')} closer to the text above than to its own. Moved to its own.`, all.filter(t => t.head).flatMap(t => { const k = flow(t.e.parentElement), i = k.indexOf(t.e); if (i < 1 || i === k.length - 1) return []; const p = k[i - 1], up = t.b.top - box(p).bottom, down = box(k[i + 1]).top - t.b.bottom; if (up < 0 || down < 6 || up > 42 || up >= down * 1.15 || p.textContent.trim().length < 40 && !HEAD.test(p.tagName) && box(p).height < 60 || HEAD.test(p.tagName)) return []; const below = Math.min(down, Math.max(10, t.size * .6)), above = Math.max(up, below * 2.4, t.size * 1.2); return [{ e: t.e, css: { 'margin-top': `${Math.round(px(t.s.marginTop) + above - up)}px`, 'margin-bottom': `${Math.round(Math.max(0, px(t.s.marginBottom) + below - down))}px` } }]; }));
  // 9. The headline doesn't stand out
  const heads = all.filter(t => t.head), h1 = heads.find(t => t.e.localName === 'h1'), top = Math.max(0, ...heads.filter(t => t !== h1).map(t => t.size)); if (h1 && (h1.size < body * 1.45 || h1.size < top - 1)) { const to = Math.round(Math.max(body * 1.9, top * 1.2)); add('meek', "The headline doesn't lead", () => 'It was about as big as the rest. Now you see it first.', [{ e: h1.e, css: { 'font-size': `${to}px`, 'line-height': '1.15' } }]); }
  // 10. A long text set in the middle: every line starts somewhere else
  add('centred', 'Long text in the middle', () => 'Every line starts somewhere else, that tires the eye. Set to the left.', reading.filter(t => t.block && t.lines > 3 && t.long > 170 && t.s.textAlign === 'center').flatMap(t => {
    // What belongs to it goes along, or the headline would stay in the middle over a text on the left
    const p = t.e.parentElement, k = flow(p), all_ = css(p).textAlign === 'center' && k.length < 9 ? [p, ...k.filter(x => css(x).textAlign === 'center' && !filled(x))] : [t.e]; return all_.map(e => ({ e, css: { 'text-align': 'left', ...(e !== p && px(css(e).marginLeft) > 1 && !/^inline/.test(css(e).display) ? { 'margin-left': '0' } : {}) } }));
  }));
  // 11. Many sizes that are nearly the same look like a mistake
  const uses = new Map(); for (const t of all) if (!t.code) uses.set(t.size, (uses.get(t.size) || 0) + 1); const sizes = [...uses].sort((a, b) => b[1] - a[1]), keep = []; for (const [z] of sizes) if (!keep.some(k => Math.abs(k - z) / k < .13)) keep.push(z);
  if (uses.size > 7 && keep.length < uses.size - 1) { const least = z => keep.filter(k => k >= Math.min(z, 13)), snap = z => least(z).reduce((a, k) => Math.abs(k - z) < Math.abs(a - z) ? k : a); add('sizes', 'Too many text sizes', () => `${uses.size} sizes, many nearly the same. Now ${keep.length}.`, all.filter(t => !t.code && snap(t.size) !== t.size && !out.some(f => f.fix.some(x => x.e === t.e && x.css['font-size']))).map(t => ({ e: t.e, css: { 'font-size': `${snap(t.size)}px` } }))); }
  // 12. The same kind of thing with different corners
  const round = (list, share) => { const r = list.map(e => [e, px(css(e).borderTopLeftRadius)]).filter(([e, v]) => v > 0 && v < box(e).height * .4 && css(e).borderTopLeftRadius === css(e).borderBottomRightRadius), n = new Map(); for (const [, v] of r) n.set(v, (n.get(v) || 0) + 1); if (n.size < share) return []; const to = [...n].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]; return r.filter(([, v]) => v !== to).map(([e]) => ({ e, css: { 'border-radius': `${to}px` } })); };
  const beside = [...new Set(presses.map(e => e.parentElement))].flatMap(p => { const k = presses.filter(e => e.parentElement === p && filled(e)), r = k[0] && css(k[0]).borderTopLeftRadius; return k.length > 1 && k.length < 6 ? k.filter(e => css(e).borderTopLeftRadius !== r).map(e => ({ e, css: { 'border-radius': r } })) : []; });
  add('corners', "Corners that don't match", n => `${some(n, 'thing')} rounder or sharper than the others. Made the same.`, [...round(boxes, 3), ...round([...presses, ...document.body.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea')].filter(e => !e.closest('#matte-ui')), 3).filter(f => !beside.some(b => b.e === f.e)), ...beside]);
  // 13. A picture pulled out of shape
  add('pulled', 'Picture out of shape', n => `${some(n, 'picture')} squeezed or stretched. Cropped instead.`, [...document.images].filter(e => { const b = box(e); return !e.closest('#matte-ui') && b.width > 24 && b.height > 24 && e.naturalWidth > 1 && css(e).objectFit === 'fill' && Math.abs(b.width / b.height / (e.naturalWidth / e.naturalHeight) - 1) > .07; }).map(e => ({ e, css: { 'object-fit': 'cover' } })));
  // 14. Things in a row that nearly touch
  add('squeezed', 'Squeezed together', n => `${some(n, 'group')} whose boxes nearly touch. Moved apart.`, [...new Set(boxes.map(e => e.parentElement))].flatMap(p => { const s = css(p), k = flow(p), g = px(s.columnGap), r = px(s.rowGap); if (!/flex|grid/.test(s.display) || k.length < 2 || !k.every(x => boxes.includes(x))) return []; const near = k.slice(1).some((x, i) => { const a = box(k[i]), b = box(x), dx = b.left - a.right, dy = b.top - a.bottom; return dx > .5 && dx < 9 || dy > .5 && dy < 9 && dx < 0; }); return near && Math.min(g || 99, r || 99) < 9 ? [{ e: p, css: { gap: '18px' } }] : []; }));
  return out;
}
/** A box the same colour as what's behind it isn't a box to the eye. */
const same = (e, eye) => { const a = eye(e).back, b = e.parentElement && eye(e.parentElement).back; return !!b && Math.abs(a.l - b.l) < .012 && Math.abs(a.c - b.c) < .012; };

/** What makes the page wider than this narrow window, and how it fits. Run on a copy as wide as a phone. */
export function toowide() {
  // Cut off by a box that hides what sticks out is no better than sticking out, unless the page had it like that
  const hides = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = css(p).overflowX; if (/auto|scroll/.test(o)) return null; if (/hidden|clip/.test(o)) return p; } return null; }, all = [...document.body.querySelectorAll('*')].filter(e => !e.closest('#matte-ui,svg') && box(e).width > 0), cut = e => { const p = hides(e); return !!p && box(e).right > box(p).right + 1; }, had = new Set(all.filter(cut)), lost = () => all.filter(e => !had.has(e) && cut(e));
  const wide = () => document.documentElement.scrollWidth > innerWidth + 1, over = () => wide() || lost().length > 0, fix = []; if (!wide()) return null; const put = [], set = (e, o) => { fix.push({ e, css: o }); for (const [p, v] of Object.entries(o)) { put.push([e, p, e.style.getPropertyValue(p), e.style.getPropertyPriority(p)]); e.style.setProperty(p, v, 'important'); } };
  for (let n = 0; n < 40 && over(); n++) {
    const gone = new Set(lost()), out = all.filter(e => gone.has(e) || box(e).right > innerWidth + 1 && !inside(e)); if (!out.length) break;
    let did = false; for (const e of out) {          // from the outside in: a row that wraps often settles everything in it
      const s = css(e), p = e.parentElement, ps = css(p), b = box(e), tries = [];
      if (/^(table|pre)$/.test(e.localName)) tries.push({ display: 'block', 'max-width': '100%', 'overflow-x': 'auto' }); if (/grid/.test(s.display)) tries.push({ 'grid-template-columns': 'minmax(0, 1fr)' }); if (/flex/.test(s.display) && /row/.test(s.flexDirection) && s.flexWrap === 'nowrap') tries.push({ 'flex-wrap': 'wrap' });
      if (/grid/.test(ps.display) && b.width > innerWidth - 8 && s.width !== 'auto') tries.push([[p, { 'grid-template-columns': 'minmax(0, 1fr)' }], [e, { 'min-width': '0', 'max-width': '100%' }]]);
      if (/grid/.test(ps.display)) tries.push([p, { 'grid-template-columns': 'minmax(0, 1fr)' }]); if (b.width > innerWidth - 8 || px(s.minWidth) > 60) tries.push({ 'min-width': '0', 'max-width': '100%', ...(e.matches('img,video,canvas,iframe') ? { height: 'auto' } : {}) }); if (s.whiteSpace === 'nowrap') tries.push({ 'white-space': 'normal' }); if ([...e.childNodes].some(c => c.nodeType === 3 && c.data.trim())) tries.push({ 'overflow-wrap': 'anywhere', 'min-width': '0' });
      const was = document.documentElement.scrollWidth, wide = b.right; for (const t of tries) { const steps = !Array.isArray(t) ? [[e, t]] : Array.isArray(t[0]) ? t : [t]; if (steps.every(([x, o]) => fix.some(f => f.e === x && Object.keys(o).every(k => k in f.css)))) continue; const had = put.length, n_ = fix.length; for (const [x, o] of steps) set(x, o); if (document.documentElement.scrollWidth < was - 1 || box(e).right < wide - 2) { did = true; break; } while (put.length > had) { const [y, p_, v, i] = put.pop(); v ? y.style.setProperty(p_, v, i) : y.style.removeProperty(p_); } fix.length = n_; }
      if (did) break;
    } if (!did) break;
  }
  const good = !over(); for (const [y, p, v, i] of put.reverse()) v ? y.style.setProperty(p, v, i) : y.style.removeProperty(p); if (!good || !fix.length) return { good: false };
  return { good, id: 'phone', name: 'Too wide for a phone', see: 'It scrolled sideways there. Now it fits.', phone: true, fix };
}
/** In something that scrolls on its own, sticking out is fine. */
const inside = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(css(p).overflowX)) return true; return false; };
