// Runs inside the page when someone draws on it, next to looks.mjs. A pencil draws, a finger scrolls. Sends the drawing with what's under it.
const CFG = window.__matte, KEEP = 'matte-drawing', INK = '#ff3b30', kept = (() => { try { return JSON.parse(sessionStorage.getItem(KEEP)); } catch { return null; } })();
const ui = Object.assign(document.createElement('div'), { id: 'matte-ui' }), root = ui.attachShadow({ mode: 'open' }); document.documentElement.append(ui);
root.innerHTML = `<style>
:host{all:initial} canvas{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483646;touch-action:pan-x pan-y pinch-zoom;cursor:crosshair} canvas.off{pointer-events:none}
nav{position:fixed;z-index:2147483647;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px;border-radius:14px;background:#1c1b1a;color:#f4f1ec;font:500 15px/1 system-ui,sans-serif;max-width:calc(100vw - 20px);-webkit-user-select:none;user-select:none}
button{all:unset;box-sizing:border-box;min-height:44px;padding:0 14px;border-radius:10px;display:grid;place-items:center;cursor:pointer;white-space:nowrap} button:focus-visible{outline:2px solid #fff} button[aria-pressed=true]{background:#3b3835} button:disabled{opacity:.35;cursor:default} #send{background:#ff3b30;color:#fff;font-weight:650;margin-left:4px} #send:disabled{background:#3b3835}
p{margin:0;padding:0 12px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} p:empty{display:none} i{width:1px;height:22px;background:#4a4642;margin:0 4px}
@media(max-width:560px){button{padding:0 9px;font-size:14px} p{display:none} nav[data-say] p{display:block;position:absolute;left:0;right:0;bottom:100%;margin-bottom:8px;padding:12px;border-radius:12px;background:#1c1b1a;text-align:center}}
</style><canvas></canvas><nav aria-label="Drawing"><button id="draw" aria-pressed="true">Draw</button><button id="use" aria-pressed="false">Use the page</button><i></i><button id="undo" disabled>Undo</button><button id="clear" disabled>Clear</button><p role="status"></p><button id="send" disabled>Send</button></nav>`;
const $ = s => root.querySelector(s), board = $('canvas'), ctx = board.getContext('2d'); let strokes = [], now = null, old = kept?.strokes || [], finger = false, busy = false;
const say = t => { $('p').textContent = t; t ? $('nav').dataset.say = 1 : delete $('nav').dataset.say; };

// ---------- drawing ----------
const line = (c, s, from = 1) => { c.lineCap = c.lineJoin = 'round'; for (let i = from; i < s.length; i++) { c.lineWidth = 1.5 + 3 * s[i][2]; c.beginPath(); c.moveTo(s[i - 1][0], s[i - 1][1]); c.lineTo(s[i][0], s[i][1]); c.stroke(); } if (s.length === 1) { c.beginPath(); c.arc(s[0][0], s[0][1], 2.5, 0, 7); c.fill(); } };
const place = () => { const d = devicePixelRatio || 1; ctx.setTransform(d, 0, 0, d, -scrollX * d, -scrollY * d); ctx.strokeStyle = ctx.fillStyle = INK; };
function redraw() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, board.width, board.height); place(); ctx.globalAlpha = .28; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round'; for (const s of old) { ctx.beginPath(); s.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.stroke(); } ctx.globalAlpha = 1; strokes.forEach(s => line(ctx, s.p)); if (now) line(ctx, now.p); }
const size = () => { const d = devicePixelRatio || 1; board.width = innerWidth * d; board.height = innerHeight * d; redraw(); };
const buttons = () => { for (const id of ['undo', 'clear', 'send']) $('#' + id).disabled = busy || !strokes.length && !(id === 'clear' && old.length); };
addEventListener('resize', size); addEventListener('scroll', redraw, { passive: true, capture: true });
for (const t of ['touchstart', 'touchmove']) board.addEventListener(t, e => { if (finger || [...e.changedTouches].some(x => x.touchType === 'stylus')) e.preventDefault(); }, { passive: false });          // without this the Pencil scrolls the page
const at = e => [Math.round((e.clientX + scrollX) * 10) / 10, Math.round((e.clientY + scrollY) * 10) / 10, e.pointerType === 'pen' ? Math.round(e.pressure * 100) / 100 : .5];
board.addEventListener('pointerdown', e => { if (busy || e.button || e.pointerType === 'touch' && !finger) return; board.setPointerCapture(e.pointerId); now = { id: e.pointerId, t: Date.now(), p: [at(e)] }; place(); line(ctx, now.p); });
board.addEventListener('pointermove', e => { if (e.pointerId !== now?.id) return; const n = now.p.length; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) now.p.push(at(x)); place(); line(ctx, now.p, n); });
for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, e => { if (e.pointerId !== now?.id) return; now.end = Date.now(); strokes.push(now); now = null; say(''); buttons(); });
let taps = 0; board.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && !finger && !strokes.length && ++taps === 3) { finger = true; say('Now your finger draws. Two fingers scroll in "Use the page".'); } });
const mode = draw => { board.classList.toggle('off', !draw); $('#draw').setAttribute('aria-pressed', draw); $('#use').setAttribute('aria-pressed', !draw); };
$('#draw').onclick = () => mode(true); $('#use').onclick = () => mode(false); $('#undo').onclick = () => { strokes.pop(); redraw(); buttons(); }; $('#clear').onclick = () => { strokes = []; old = []; sessionStorage.removeItem(KEEP); redraw(); buttons(); say(''); };

// ---------- what is under it ----------
const box = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]), l = Math.min(...x), t = Math.min(...y); return { l, t, r: Math.max(...x), b: Math.max(...y) }; };
const near = (a, b, d) => a.l - d < b.r && b.l - d < a.r && a.t - d < b.b && b.t - d < a.b, join = (a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) });
/** Strokes made close together, in time and on the page, are one mark: a word, an arrow with its head, a cross. */
function marks() {
  const out = []; for (const s of strokes) { const b = box(s.p), last = out.at(-1); if (last && s.t - last.end < 1500 && near(last.box, b, 45)) { last.box = join(last.box, b); last.end = s.end; last.strokes.push(s.p); } else out.push({ box: b, end: s.end, strokes: [s.p] }); } return out;
}
const closed = p => { const b = box(p), w = Math.hypot(b.r - b.l, b.b - b.t); return p.length > 8 && w > 30 && Math.min(b.r - b.l, b.b - b.t) > w * .12 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < w * .3; };
const inside = (x, y, p) => { let i = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > y !== p[b][1] > y && x < (p[b][0] - p[a][0]) * (y - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) i = !i; return i; };
const rect = e => { const r = e.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY }; }, seen = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .02; };
/** For an element that only holds text, the box of the text itself: a heading is as wide as its column, but people circle the words. */
const words = e => { if (!e.childNodes.length || e.children.length || !e.textContent.trim() || parse(getComputedStyle(e).backgroundColor)?.a > .02) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY }; };
/** Points along a stroke, at most 8 px apart, however fast it was drawn. */
const along = p => p.flatMap((q, i) => { if (!i) return [q]; const a = p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 8)); return Array.from({ length: n }, (_, k) => [a[0] + (q[0] - a[0]) * (k + 1) / n, a[1] + (q[1] - a[1]) * (k + 1) / n]); });
const things = () => [...document.body.querySelectorAll('*')].filter(e => !e.closest('#matte-ui,script,style,noscript,template') && !e.parentElement?.closest('svg') && seen(e)).map(e => ({ e, ...(words(e) || rect(e)) })).filter(o => o.r - o.l > 1 && o.b - o.t > 1);
const at1 = (list, [x, y]) => list.filter(o => x >= o.l && x <= o.r && y >= o.t && y <= o.b).sort((a, b) => (a.r - a.l) * (a.b - a.t) - (b.r - b.l) * (b.b - b.t))[0]?.e;
const area1 = (list, e) => { const o = list.find(o => o.e === e); return Math.max(100, (o.r - o.l) * (o.b - o.t)); };          // a small thing under the ink matters more than the big box behind it
const about = e => { if (!e) return 'nothing'; const open = e.cloneNode(false).outerHTML.replace(/<\/[\w-]+>$/, ''), text = (e.innerText || e.alt || e.value || e.placeholder || '').replace(/\s+/g, ' ').trim(), r = rect(e); return `${selector(e)}   ${open.length > 140 ? open.slice(0, 137) + '...' : open}${text ? ` "${text.length > 60 ? text.slice(0, 57) + '...' : text}"` : ''} ${Math.round(r.r - r.l)}x${Math.round(r.b - r.t)}`; };
function describe(m, list) {
  const b = m.box, spot = `at ${Math.round(b.l)},${Math.round(b.t)}, ${Math.round(b.r - b.l)}x${Math.round(b.b - b.t)}`, area = p => { const q = box(p); return (q.r - q.l) * (q.b - q.t); };
  for (const loop of m.strokes.filter(closed).sort((x, y) => area(y) - area(x)).slice(0, 2)) {          // a ring counts even with writing next to it. A letter like O has nothing inside
    const inn = list.filter(o => [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]].filter(([x, y]) => inside(o.l + x * (o.r - o.l), o.t + y * (o.b - o.t), loop)).length >= 4), top = inn.filter(o => !inn.some(p => p !== o && p.e.contains(o.e))), rest = m.strokes.length - 1;
    if (top.length) return { spot, says: rest > 1 ? 'a ring with writing next to it, around' : 'a ring around', on: top.slice(0, 8).map(o => about(o.e)) };
  }
  const all = m.strokes.flatMap(along), hit = new Map(); for (const q of all) { const e = at1(list, q); if (e) hit.set(e, (hit.get(e) || 0) + 1 / Math.sqrt(area1(list, e))); }
  const long = m.strokes.reduce((a, s) => s.length > a.length ? s : a), w = box(long), far = Math.hypot(long[0][0] - long.at(-1)[0], long[0][1] - long.at(-1)[1]), a = at1(list, long[0]), z = at1(list, long.at(-1)); let len = 0; for (let i = 1; i < long.length; i++) len += Math.hypot(long[i][0] - long[i - 1][0], long[i][1] - long[i - 1][1]);
  if (far > 60 && len < far * 1.5 && m.strokes.length <= 3 && a !== z) return { spot, says: 'a line or an arrow', on: ['from: ' + about(a), 'to: ' + about(z)] };
  return { spot, says: m.strokes.length > 3 ? 'writing or a drawing, over' : 'over', on: [...hit].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([e]) => about(e)) };
}

/** One picture for marks near each other, so a small drawing on a long page isn't shrunk to nothing. */
function views(list) { const out = [], end = document.documentElement.scrollHeight; for (const m of [...list].sort((a, b) => a.box.t - b.box.t)) { const t = Math.max(0, m.box.t - 160), b = Math.min(Math.max(end, m.box.b), m.box.b + 160), v = out.at(-1); if (v && t < v.b + 200 && b - v.t < 1800) v.b = Math.max(v.b, b); else out.push({ t, b }); } return out.map(v => { const short = Math.max(0, 420 - (v.b - v.t)) / 2, t = Math.max(0, v.t - short); return { t, b: v.b + short }; }).slice(0, 5); }

const post = (what, o) => fetch(`/__matte/${what}`, { method: o ? 'POST' : 'GET', headers: { 'x-matte': CFG.token }, ...(o ? { body: JSON.stringify(o) } : {}) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
$('#send').onclick = async () => {
  busy = true; buttons(); say('Sending...'); await new Promise(r => setTimeout(r, 30));
  try {
    const list = marks().map((m, i) => ({ ...m, n: i + 1 })), all = things(), images = []; for (const v of views(list)) images.push(await PICTURE(list, v));
    await post('drawn', { page: location.pathname + location.search, width: innerWidth, height: innerHeight, marks: list.map(m => ({ n: m.n, ...describe(m, all) })), images });
    old = strokes.map(s => s.p); strokes = []; try { sessionStorage.setItem(KEEP, JSON.stringify({ strokes: old, y: scrollY })); } catch { /* too big to keep, then it isn't shown after the change */ } redraw(); say('Sent. The page changes here when it\'s done.');
  } catch (e) { say(`That didn't send (${e.message}). Your drawing is still here, try again.`); }
  busy = false; buttons();
};
if (kept) { say('Changed. Your drawing is still there, faded, to compare.'); const back = () => scrollTo(scrollX, kept.y); back(); addEventListener('load', back); sessionStorage.removeItem(KEEP); }
size(); buttons();
(async () => { for (;;) try { if ((await post('next')).reload) { if (strokes.length || now) { say('It has changed. Send or clear your new drawing to see it.'); while (strokes.length || now) await new Promise(r => setTimeout(r, 500)); } if (old.length) sessionStorage.setItem(KEEP, JSON.stringify({ strokes: old, y: scrollY })); return location.reload(); } } catch { await new Promise(r => setTimeout(r, 3000)); } })();
