// "Closer": you tap the look nearest to your picture and get six new ones around it. matte keeps a few thousand pictures you could have in mind, drops the ones your taps rule out,
// and shows the six looks that are together closest to what's left. No AI is asked, so a round costs nothing.
import { toLch, toRgb, css, parse2 } from './looks.mjs';
const rad = Math.PI / 180, lab = c => [c.l, c.c * Math.cos(c.h * rad), c.c * Math.sin(c.h * rad)], hex = ([l, a, b]) => css({ ...toRgb({ l: Math.min(1, Math.max(0, l)), c: Math.hypot(a, b), h: (Math.atan2(b, a) / rad + 360) % 360 }), a: 1 }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Random numbers that come out the same for the same start, so a session can be played again. */
export const dice = (seed = 1) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const bell = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

// ---------- a look as a point: four colours, a shape, a type, a light ----------
const INK = ['page', 'card', 'ink', 'main'], MORE = ['band', 'block', 'soft', 'link', 'line'], SHAPE = { round: [0, 28], border: [0, 4], depth: [0, .9], space: [.6, 2], size: [.7, 1.8], weight: [-300, 300] };
/** From what stands on the page (colours as LCH) to a point, and back to the knobs that make it. `base`: the look the knobs go on top of. */
export const point = n => ({ ...Object.fromEntries(MORE.filter(c => n[c]).map(c => [c, Array.isArray(n[c]) ? n[c] : lab(n[c])])), ...Object.fromEntries(INK.map(c => [c, Array.isArray(n[c]) ? n[c] : lab(n[c])])), ...Object.fromEntries(Object.keys(SHAPE).map(s => [s, n[s]])), hard: n.shadow === 'hard' || n.hard === true, font: n.font, text: n.text, wash: n.wash || 'none' });
export function toKnobs(p, base) {
  const k = Object.fromEntries([...INK, ...MORE].filter(c => p[c] && !(base.worn?.own && base[c] && Math.hypot(...p[c].map((v, i) => v - base[c][i])) < .015)).map(c => [c, hex(p[c])])); const off = (n, by) => Math.abs(p[n] - base[n]) >= by;                      // what stayed the same stays the look's own
  if (off('round', 1)) k.round = Math.round(p.round); if (off('border', .5)) k.border = Math.round(p.border * 2) / 2; if (off('depth', .04) || p.hard !== base.hard && p.depth >= .06) { k.shadow = p.depth < .06 ? 'none' : p.hard ? 'hard' : 'soft'; k.depth = +p.depth.toFixed(2); }
  const on = base.worn || { space: 1, size: 1, weight: 0 };                  // the look may already have turned these: go on from there
  k.space = +clamp(on.space * p.space / base.space, .4, 2.4).toFixed(2); k.size = +clamp(on.size * p.size / base.size, .6, 1.8).toFixed(2); k.weight = Math.round((on.weight + p.weight - base.weight) / 100) * 100; if (p.font !== base.font) k.font = p.font; if (p.text !== base.text) k.text = p.text; if (p.wash !== base.wash) k.wash = p.wash; return k;
}
/** What stands on the page now, next to the same page with nothing on it: spacing and titles only mean something compared to that. */
export const against = (n, n0) => ({ ...point({ ...n, space: roomier(n.rooms, n0.rooms), size: n0.head ? n.head / n0.head : 1, weight: n.bold - n0.bold }), worn: n.worn });
/** How much roomier most of the page is: the middle one of all boxes and sections, where the big ones and the roomy ones count more. */
function roomier(now, was) {
  const l = (was || []).map(([w, size], i) => [now[i][0] / w, w * size, w]).filter(x => x[2] >= 4).sort((a, b) => a[0] - b[0]); let half = l.reduce((t, x) => t + x[1], 0) / 2; for (const [r, w] of l) if ((half -= w) <= 0) return r || 1; return 1;
}
/** How far apart two looks are, in about the order an eye would put them. */
export const WEIGH = { page: 2.6, card: 1.6, ink: 1.8, main: .7, round: .8, border: .5, depth: .8, space: .6, size: .35, weight: .45, font: .35, text: 1, wash: 1.5 };
const MOST = { round: 16, border: 3, depth: .6, space: .6, size: .4, weight: 300 };
const KINDS = new Map(), kind = v => { if (!KINDS.has(v)) KINDS.set(v, KINDS.size); return KINDS.get(v); }, FOUR = INK.length, SHAPES = Object.keys(MOST);
/** A look as plain numbers, so thousands can be compared in a blink. */
const flat = p => { const v = new Float64Array(FOUR * 3 + SHAPES.length + 5); let i = 0; for (const c of INK) { v[i++] = p[c][0] / .35; v[i++] = p[c][1] / .35; v[i++] = p[c][2] / .35; } for (const s of SHAPES) v[i++] = p[s] / MOST[s]; v[i++] = kind(p.font); v[i++] = kind(p.text); v[i++] = p.wash === 'none' ? -1 : kind(p.wash); v[i++] = p.hard ? 1 : 0; v[i] = p.depth > .06 ? 1 : 0; return v; };
function gap(a, b) {
  let d = 0, i = 0; for (let c = 0; c < FOUR; c++, i += 3) { const x = a[i] - b[i], y = a[i + 1] - b[i + 1], z = a[i + 2] - b[i + 2], q = x * x + y * y + z * z; d += WEIGH[INK[c]] * (q >= 1 ? 1 : Math.sqrt(q)); } for (let s = 0; s < SHAPES.length; s++, i++) { const x = Math.abs(a[i] - b[i]); d += WEIGH[SHAPES[s]] * (x > 1 ? 1 : x); }
  if (a[i] !== b[i]) d += WEIGH.font; if (a[i + 1] !== b[i + 1]) d += WEIGH.text; if (a[i + 2] !== b[i + 2]) d += (a[i + 2] < 0 || b[i + 2] < 0 ? 1 : .35) * WEIGH.wash; return a[i + 3] !== b[i + 3] && a[i + 4] && b[i + 4] ? d + .3 : d;
}
export const between = (a, b) => gap(flat(a), flat(b));

// ---------- the pictures you could have in mind ----------
/** The library that comes with matte (pictures.json), as points. */
export const library = list => list.map(p => point({ ...p, ...Object.fromEntries([...INK, ...MORE].filter(c => p[c]).map(c => [c, toLch(parse2(p[c]))])) }));
const any = (list, r) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
function shake(p, r, much) {
  const q = { ...p }, l = bell(r) * .05 * much, a = bell(r) * .018 * much, b = bell(r) * .018 * much; for (const c of INK) q[c] = [clamp(p[c][0] + (c === 'ink' ? -l * .4 : l) + bell(r) * .02 * much, 0, 1), p[c][1] + a * (c === 'main' ? 2.5 : 1) + bell(r) * .006 * much, p[c][2] + b * (c === 'main' ? 2.5 : 1) + bell(r) * .006 * much];
  for (const [s, [lo, hi]] of Object.entries(SHAPE)) q[s] = r() < .5 ? p[s] : clamp(p[s] + bell(r) * (hi - lo) * .09 * much, lo, hi); return q;
}
const readable = p => Math.abs(p.ink[0] - p.page[0]) > .38 && Math.abs(p.ink[0] - p.card[0]) > .36;
/** The things you can like about a look on their own. Colours belong together, and so does what makes a card stand out. */
const PARTS = { colour: [...INK, ...MORE], light: ['wash'], shape: ['round', 'border', 'depth', 'hard'], type: ['font', 'text', 'size', 'weight'], room: ['space'] };
const lend = (to, from, part) => { const q = { ...to }; for (const f of PARTS[part]) { delete q[f]; if (from[f] !== undefined) q[f] = from[f]; } return q; };
/** What someone can like about a card, as they'd say it. */
export const LIKES = { all: 'All', colour: 'Colours', shape: 'Shape', type: 'Type', room: 'Space' };
/** Everything a round offers: each card whole, and one thing of it on the look you have. `i`: which card, `p`: the look that comes out. What wouldn't change anything isn't offered. */
export const offers = (here, cards) => cards.flatMap((c, i) => Object.keys(LIKES).map(like => ({ i, like, p: like === 'all' ? c : like === 'colour' ? lend(lend(here, c, 'colour'), c, 'light') : lend(here, c, like) })).filter(o => o.like === 'all' || between(o.p, here) > .08));
/** Part of the way from one look to another. */
function halfway(a, b, t) { const q = { ...b }; for (const c of [...INK, ...MORE]) if (a[c] && b[c]) q[c] = a[c].map((v, i) => v + (b[c][i] - v) * t); for (const f in SHAPE) q[f] = a[f] + (b[f] - a[f]) * t; return q; }
/** One picture put together from the looks on the table and from looks other people had in mind: colours, shape, type and light each come from one of them. */
function imagine(table, others, r, own) {
  const from = () => r() < own || !others.length ? any(table, r) : any(others, r), first = from(); let p = first; for (const part of ['light', 'shape', 'type', 'room']) if (r() < .5) p = lend(p, from(), part); return shake(p, r, 1);
}
export const HOW = { split: 3, many: 1600, own: .3, sharp: 9, stay: .3, like: 2, same: .3, part: .5, pool: 220, heads: 260, turns: ['any'] };
/** Starts from the looks on the table. `took`: which one was tapped, `paint`: whose colours were taken. */
export function begin(table, took, paint = took, others = [], seed = 1, how = HOW) {
  const r = dice(seed), all = []; if (others.length && how.like) {                                      // pictures that resemble a look on the table come up more: those looks know what the words meant
    const T = table.map(flat), d = others.map(o => { const f = flat(o); return Math.min(...T.map(t => gap(f, t))); }), w = d.map(x => Math.exp(-x / how.like)), sum = w.reduce((a, b) => a + b, 0); let run = 0; const upTo = w.map(x => run += x / sum); others = Array.from({ length: 600 }, () => { const x = r(); let a = 0, b = upTo.length - 1; while (a < b) { const m = a + b >> 1; upTo[m] < x ? a = m + 1 : b = m; } return others[a]; }); } const here = { ...lend(table[took], table[paint], 'colour') };
  for (let n = 0; all.length < how.many; n++) { let p = imagine(table, others, r, how.own); for (const part in PARTS) if (r() < how.same) p = lend(p, here, part); if (how.part < 1) p = halfway(here, p, how.part + (1 - how.part) * r()); if (readable(p) || n > how.many * 6) all.push(p); }
  return tapped({ all, here, r, how, round: 0 }, [here, ...table.filter((_, i) => i !== took && i !== paint)], 0);
}
/** What a tap says: pictures nearer to another card than to the tapped one get unlikely. What's left is drawn again, with small changes. */
export function tapped(s, cards, i) {
  const { r, how } = s, C = cards.map(flat), w = s.all.map(p => { const f = flat(p), d = C.map(c => gap(c, f)), mine = d[i], off = .12 * (mine + 1); return 1 / d.reduce((t, x) => t + Math.exp(clamp((mine - x) / off * how.sharp / 9, -30, 30)), 0); }), sum = w.reduce((a, b) => a + b, 0), all = [], here = cards[i];
  let at = r() / how.many, k = 0, run = w[0] / sum; for (let n = 0; n < how.many; n++) { while (at > run && k < w.length - 1) run += w[++k] / sum; const p = s.all[k]; let q = r() < how.stay ? p : shake(p, r, .5); if (!readable(q)) q = p; all.push(q); at += 1 / how.many; }
  return { ...s, all: s.held ? all.map(p => kept(p, s.held, here)) : all, here, round: s.round + 1 };
}
/** What you set by hand stays as it is, in every picture you could still have in mind. `fields`: page, ink, round and so on. Text that can't be read on it takes the text colour you have. */
export function hold(s, here, fields) {
  if (!Array.isArray(fields)) { here = { ...here, ...Object.fromEntries(Object.entries(fields).map(([c, x]) => [c, lab(toLch(parse2(x)))])) }; fields = Object.keys(fields); }      // colours as they were picked: measuring them again would drift
  const held = { ...s.held }; for (const f of fields) if (here[f] !== undefined) held[f] = here[f]; return { ...s, held, here, all: s.all.map(p => kept(p, held, here)) };
}
const kept = (p, held, here) => { const q = { ...p, ...held }; return readable(q) ? q : { ...q, ink: here.ink }; };
/** The next looks: each one is picked so that, with the ones before it and the one you have, whatever you picture is as near as possible to one of them. */
export function next(s, count = 6) {
  const few = (n, step, off = 0) => Array.from({ length: n }, (_, i) => s.all[(i * step + off) % s.all.length]), here = flat(s.here), heads = few(s.how.heads, 5, 3).map(flat), near = heads.map(h => gap(here, h)), out = [];
  const turn = s.how.turns?.[(s.round - 1) % s.how.turns.length], parts = turn === 'any' ? Object.keys(PARTS) : turn && turn !== 'all' ? [turn] : [], pool = [...(turn && turn !== 'any' && turn !== 'all' ? [] : few(s.how.pool, 7)), ...parts.flatMap((part, i) => few(Math.ceil(s.how.pool / parts.length), 11, i).map(p => lend(s.here, p, part)))].filter(readable), D = pool.map(p => { const ways = (s.round <= s.how.split ? offers(s.here, [p]).map(o => o.p) : [p]).map(flat); return heads.map(h => { let d = Infinity; for (const f of ways) { const g = gap(f, h); if (g < d) d = g; } return d; }); });
  for (let n = 0; n < count; n++) { let best = -1, top = -1; D.forEach((row, i) => { if (!row) return; let g = 0; for (let j = 0; j < row.length; j++) if (row[j] < near[j]) g += near[j] - row[j]; if (g > top) { top = g; best = i; } }); if (best < 0) break; out.push(pool[best]); D[best].forEach((v, j) => { if (v < near[j]) near[j] = v; }); D[best] = null; }
  return out;
}

// ---------- saying what's different ----------
const NAMES = [[20, 'pink'], [50, 'red'], [75, 'orange'], [112, 'yellow'], [160, 'green'], [215, 'teal'], [275, 'blue'], [318, 'purple'], [360, 'pink']], WASH = { none: 'plain background', glow: 'a glow behind it', fade: 'a fading background', lines: 'lines in the background', dots: 'dots in the background' };
const hue = c => (Math.atan2(c[2], c[1]) / rad + 360) % 360, vivid = c => Math.hypot(c[1], c[2]), called = c => vivid(c) < .04 ? 'grey' : NAMES.find(([to]) => hue(c) <= to)[1];
const shade = c => ({ red: 'pink', orange: 'peach' })[called([0, c[1] * 9, c[2] * 9])] || called([0, c[1] * 9, c[2] * 9]), tint = c => vivid(c) < .012 ? c[0] > .93 ? 'white' : c[0] < .25 ? 'black' : 'grey' : c[0] < .35 ? `dark ${called([0, c[1] * 9, c[2] * 9])}` : c[0] > .8 ? hue(c) > 55 && hue(c) < 105 ? 'cream' : `pale ${shade(c)}` : vivid(c) < .04 ? `greyish ${shade(c)}` : called(c);
/** What makes look `b` different from look `a`, the clearest thing first. */
export function says(a, b) {
  const by = (d, one, more, less) => [Math.abs(d) / one, d > 0 ? more : less], out = [tint(a.page) !== tint(b.page) ? [3, `${tint(b.page)} page`] : by(b.page[0] - a.page[0], .04, 'lighter page', 'darker page'), tint(a.page) === tint(b.page) ? by(b.page[2] - a.page[2], .012, 'warmer', 'cooler') : [0], tint(a.card) !== tint(b.card) && tint(b.card) !== tint(b.page) ? [1.3, `${tint(b.card)} cards`] : [0], by(b.round - a.round, 5, 'rounder', 'sharper corners'), by(b.depth - a.depth, .15, 'deeper shadows', 'flatter'), by(b.border - a.border, 1, 'thicker lines', 'thinner lines'),
    by(b.space - a.space, .15, 'roomier', 'tighter'), by(b.size - a.size, .15, 'bigger titles', 'smaller titles'), by(b.weight - a.weight, 150, 'bolder titles', 'thinner titles'), a.font !== b.font ? [1.2, `${b.font} titles`] : [0], a.text !== b.text ? [1.5, `${b.text} text`] : [0], a.wash !== b.wash ? [1.6, WASH[b.wash] || 'another background'] : [0],
    called(a.main) !== called(b.main) ? [1.4, `${called(b.main)} accent`] : by(vivid(b.main) - vivid(a.main), .05, 'stronger colour', 'calmer colour')];
  return out.filter(([d]) => d >= 1).sort((x, y) => y[0] - x[0]).map(([, t]) => t);
}
