// Paints the page into a picture: for the drawing from the iPad, and so an AI can see the design it wrote.
const PICTURE = (() => {
const rect = e => { const r = e.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY }; };
// ---------- a picture of the page with the drawing on it (a page can't take a real screenshot of itself, so this paints one) ----------
const own = src => { try { return /^(data|blob):/.test(src) || new URL(src, location).origin === location.origin; } catch { return false; } }, load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); setTimeout(() => ok(null), 1500); i.src = src; });
async function pictures(top) {
  const out = new Map(), jobs = [];
  for (const svg of document.querySelectorAll('svg')) { const r = rect(svg); if (svg.parentElement?.closest('svg,#matte-ui') || r.b < top.t || r.t > top.b || svg.querySelector('foreignObject') || jobs.length > 80) continue; const c = svg.cloneNode(true), s = getComputedStyle(svg); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.r - r.l); c.setAttribute('height', r.b - r.t); c.style.color = s.color; if (s.fill) c.style.fill = s.fill; if (s.stroke) c.style.stroke = s.stroke; jobs.push(load('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(c))).then(i => i && out.set(svg, i))); }
  await Promise.all(jobs); return out;
}
const COLOR = /(?:rgba?|oklch|oklab|color|hsla?|lab|lch)\([^()]*\)/g;
/** A linear gradient with its angle and stops. Other kinds become their first colour. */
function gradient(c, css, r, w, h) {
  const g = /^(repeating-)?linear-gradient\(((?:[^()]|\([^()]*\))*)\)/.exec(css); if (!g) return css.match(COLOR)?.[0]; const stops = [...g[2].matchAll(/((?:rgba?|oklch|oklab|color|hsla?|lab|lch)\([^()]*\))\s*([\d.]+%)?/g)]; if (stops.length < 2) return stops[0]?.[1];
  const side = /^to ([a-z ]+)/.exec(g[2])?.[1], a = side ? Math.atan2(/right/.test(side) - /left/.test(side), /top/.test(side) - /bottom/.test(side)) : (/^(-?[\d.]+)deg/.exec(g[2])?.[1] ?? 180) * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a), half = (Math.abs(w * x) + Math.abs(h * y)) / 2, mx = r.l + w / 2, my = r.t + h / 2;
  const out = c.createLinearGradient(mx - x * half, my - y * half, mx + x * half, my + y * half); stops.forEach((s, i) => { try { out.addColorStop(Math.min(1, Math.max(0, s[2] ? parseFloat(s[2]) / 100 : i / (stops.length - 1))), s[1]); } catch { /* a colour this browser's canvas doesn't know */ } }); return out;
}
function paint(c, e, pics, view) {
  const s = getComputedStyle(e), r = rect(e), w = r.r - r.l, h = r.b - r.t; if (s.display === 'none' || e.id === 'matte-ui' || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) return; c.save(); c.globalAlpha *= +s.opacity;
  const shown = s.visibility !== 'hidden', here = r.b > view.t && r.t < view.b, shape = () => { c.beginPath(); c.roundRect(r.l, r.t, w, h, Math.min(parseFloat(s.borderTopLeftRadius) * (/%/.test(s.borderTopLeftRadius) ? w / 100 : 1) || 0, w / 2, h / 2)); };
  if (shown && here && w > 0 && h > 0) {
    c.fillStyle = 'transparent'; c.fillStyle = s.backgroundColor; const lift = !/inset/.test(s.boxShadow) && /^(\S+\([^()]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/.exec(s.boxShadow.split(/,(?![^(]*\))/).at(-1).trim()); if (lift) { const k = c.getTransform().a; c.shadowColor = lift[1]; c.shadowOffsetX = lift[2] * k; c.shadowOffsetY = lift[3] * k; c.shadowBlur = lift[4] * k; }
    shape(); c.fill(); c.shadowColor = 'transparent'; if (/gradient/.test(s.backgroundImage)) { c.fillStyle = gradient(c, s.backgroundImage, r, w, h) || 'transparent'; shape(); c.fill(); }
    for (const [d, x, y, x2, y2] of [['Top', r.l, r.t, r.r, r.t], ['Bottom', r.l, r.b, r.r, r.b], ['Left', r.l, r.t, r.l, r.b], ['Right', r.r, r.t, r.r, r.b]]) { const b = parseFloat(s[`border${d}Width`]); if (b > 0 && s[`border${d}Style`] !== 'none') { c.strokeStyle = s[`border${d}Color`]; c.lineWidth = b; c.beginPath(); if (parseFloat(s.borderTopLeftRadius) > 3 && parseFloat(s.borderLeftWidth) > 0) { shape(); c.stroke(); break; } c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); } }
    const pic = e.tagName === 'IMG' ? e.complete && e.naturalWidth && own(e.currentSrc) && e : pics.get(e); if (pic) try { c.drawImage(pic, r.l, r.t, w, h); } catch { /* it can't be drawn, the box stays */ } else if (/^(IMG|VIDEO|CANVAS|IFRAME)$/.test(e.tagName)) { c.fillStyle = '#9a9a9a55'; c.fillRect(r.l, r.t, w, h); c.fillStyle = '#555'; c.font = '13px sans-serif'; c.fillText(`[${e.tagName.toLowerCase()}] ${e.alt || ''}`.slice(0, 60), r.l + 8, r.t + 20, w); }
  }
  if (/hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY) && e !== document.body && e !== document.documentElement) { c.beginPath(); c.rect(r.l, r.t, w, h); c.clip(); }
  const words = (t, x, y, w) => { c.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; c.fillStyle = s.color; c.textBaseline = 'middle'; c.fillText(t, x, y, w); };
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) { if (shown && here) words(e.type === 'password' ? '•••' : e.tagName === 'SELECT' ? e.selectedOptions[0]?.text || '' : /^(checkbox|radio|range|color|file)$/.test(e.type) ? '' : e.value || e.placeholder || '', r.l + (parseFloat(s.paddingLeft) || 0), (r.t + r.b) / 2, w || 1); c.restore(); return; }
  if (e.tagName.toLowerCase() !== 'svg') { const kids = [...(e.shadowRoot || e).childNodes], level = n => n.nodeType === 1 && getComputedStyle(n).position !== 'static' ? parseInt(getComputedStyle(n).zIndex) || .5 : 0;
    for (const n of kids.map((n, i) => [level(n), i, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2])) {
      if (n.nodeType === 1) paint(c, n, pics, view); else if (n.nodeType === 3 && shown && n.data.trim()) { const g = document.createRange(); for (const m of n.data.matchAll(/\S+/g)) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const q = g.getBoundingClientRect(); if (q.width && q.bottom + scrollY > view.t && q.top + scrollY < view.b) words(s.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0], q.left + scrollX, (q.top + q.bottom) / 2 + scrollY, q.width); } }
    } }
  c.restore();
}
/** `most`: the longest side in pixels. INK and line come from pencil.js, and are only needed when there is a drawing. */
async function picture(list, view, most = 1500) {
  const w = document.documentElement.clientWidth, k = Math.min(1, most / Math.max(w, view.b - view.t)) * (w < 700 ? 1.5 : 1), c = Object.assign(document.createElement('canvas'), { width: w * k, height: (view.b - view.t) * k }), x = c.getContext('2d'), pics = await pictures(view); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, 0, -view.t * k); const under = getComputedStyle(document.documentElement).backgroundColor, body = getComputedStyle(document.body).backgroundColor;
  for (const f of [under, body]) { x.fillStyle = f; x.fillRect(0, view.t, w, view.b - view.t); } paint(x, document.body, pics, view); x.globalAlpha = 1;
  for (const m of list) { x.strokeStyle = x.fillStyle = INK; m.strokes.forEach(s => line(x, s)); if (m.box.b < view.t || m.box.t > view.b) continue; const bx = Math.max(14, m.box.l - 12), by = Math.max(view.t + 14, m.box.t - 12); x.fillStyle = '#1447e6'; x.beginPath(); x.arc(bx, by, 12, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 14px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.n, bx, by + 1); x.textAlign = 'left'; }
  return c.toDataURL('image/jpeg', .85).split(',')[1];
}
return picture;
})();
