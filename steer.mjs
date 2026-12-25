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
  const k = Object.fromEntries([...INK, ...MORE].filter(c => p[c]).map(c => [c, hex(p[c])])); k.round = Math.round(p.round); k.border = Math.round(p.border * 2) / 2; k.shadow = p.depth < .06 ? 'none' : p.hard ? 'hard' : 'soft'; k.depth = +p.depth.toFixed(2);
  k.space = +clamp(p.space / base.space, .5, 2).toFixed(2); k.size = +clamp(p.size / base.size, .6, 1.8).toFixed(2); k.weight = Math.round((p.weight - base.weight) / 100) * 100; if (p.font !== base.font) k.font = p.font; if (p.text !== base.text) k.text = p.text; if (p.wash !== base.wash) k.wash = p.wash; return k;
}
/** How far apart two looks are, in about the order an eye would put them. */
export const WEIGH = { page: 2.6, card: 1.6, ink: 1.8, main: .7, round: .8, border: .5, depth: .8, space: .6, size: .35, weight: .45, font: .35, text: 1, wash: 1.5 };
const MOST = { round: 16, border: 3, depth: .6, space: .6, size: .4, weight: 300 };
export function between(a, b) {
  let d = 0; for (const c of INK) d += WEIGH[c] * Math.min(1, Math.hypot(a[c][0] - b[c][0], a[c][1] - b[c][1], a[c][2] - b[c][2]) / .35); for (const s in MOST) d += WEIGH[s] * Math.min(1, Math.abs(a[s] - b[s]) / MOST[s]);
  return d + (a.font !== b.font ? WEIGH.font : 0) + (a.text !== b.text ? WEIGH.text : 0) + (a.wash !== b.wash ? (a.wash === 'none' || b.wash === 'none' ? 1 : .35) * WEIGH.wash : 0) + (a.hard !== b.hard && a.depth > .06 && b.depth > .06 ? .3 : 0);
}

// ---------- the pictures you could have in mind ----------
const any = (list, r) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
function shake(p, r, much) {
  const q = { ...p }, l = bell(r) * .05 * much, a = bell(r) * .018 * much, b = bell(r) * .018 * much; for (const c of INK) q[c] = [clamp(p[c][0] + (c === 'ink' ? -l * .4 : l) + bell(r) * .02 * much, 0, 1), p[c][1] + a * (c === 'main' ? 2.5 : 1) + bell(r) * .006 * much, p[c][2] + b * (c === 'main' ? 2.5 : 1) + bell(r) * .006 * much];
  for (const [s, [lo, hi]] of Object.entries(SHAPE)) q[s] = r() < .5 ? p[s] : clamp(p[s] + bell(r) * (hi - lo) * .09 * much, lo, hi); return q;
}
const readable = p => Math.abs(p.ink[0] - p.page[0]) > .38 && Math.abs(p.ink[0] - p.card[0]) > .36;
/** One picture put together from the looks on the table and from looks other people had in mind: colours, shape, type and light each come from one of them. */
function imagine(table, others, r, own) {
  const from = () => r() < own || !others.length ? any(table, r) : any(others, r), c = from(), s = r() < .5 ? c : from(), t = r() < .5 ? c : from(), w = r() < .6 ? c : from(); return shake({ ...s, page: c.page, card: c.card, ink: c.ink, main: r() < .8 ? c.main : from().main, font: t.font, text: t.text, size: t.size, weight: t.weight, wash: w.wash }, r, 1);
}
export const HOW = { many: 1600, own: .6, sharp: 9, stay: .3 };
/** Starts from the looks on the table. `took`: which one was tapped, `paint`: whose colours were taken. */
export function begin(table, took, paint = took, others = [], seed = 1, how = HOW) {
  const r = dice(seed), all = []; for (let n = 0; all.length < how.many; n++) { const p = imagine(table, others, r, how.own); if (readable(p) || n > how.many * 6) all.push(p); }
  const here = { ...table[took], page: table[paint].page, card: table[paint].card, ink: table[paint].ink, main: table[paint].main }; return tapped({ all, here, r, how, round: 0 }, [here, ...table.filter((_, i) => i !== took && i !== paint)], 0);
}
/** What a tap says: pictures nearer to another card than to the tapped one get unlikely. What's left is drawn again, with small changes. */
export function tapped(s, cards, i) {
  const { r, how } = s, w = s.all.map(p => { const d = cards.map(c => between(c, p)), mine = d[i], off = .12 * (mine + 1); return 1 / d.reduce((t, x) => t + Math.exp(clamp((mine - x) / off * how.sharp / 9, -30, 30)), 0); }), sum = w.reduce((a, b) => a + b, 0), all = [], here = cards[i];
  let at = r() / how.many, k = 0, run = w[0] / sum; for (let n = 0; n < how.many; n++) { while (at > run && k < w.length - 1) run += w[++k] / sum; const p = s.all[k]; let q = r() < how.stay ? p : shake(p, r, .5); if (!readable(q)) q = p; all.push(q); at += 1 / how.many; }
  return { ...s, all, here, round: s.round + 1 };
}
/** The next looks: each one is picked so that, with the ones before it and the one you have, whatever you picture is as near as possible to one of them. */
export function next(s, count = 6) {
  const pool = s.all.slice(0, 220).map((_, i) => s.all[(i * 7) % s.all.length]), heads = s.all.slice(0, 260).map((_, i) => s.all[(i * 5 + 3) % s.all.length]), near = heads.map(h => between(s.here, h)), out = [], D = pool.map(p => heads.map(h => between(p, h)));
  for (let n = 0; n < count; n++) { let best = -1, top = -1; D.forEach((row, i) => { let g = 0; for (let j = 0; j < row.length; j++) if (row[j] < near[j]) g += near[j] - row[j]; if (g > top) { top = g; best = i; } }); if (best < 0) break; out.push(pool[best]); D[best].forEach((v, j) => { if (v < near[j]) near[j] = v; }); }
  return out;
}
