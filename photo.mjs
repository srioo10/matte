// Start from a photo: its colours, its light and how soft or busy it is become six looks. It all happens in the page, so the photo goes nowhere.
import { toLch, toRgb, css, ratio, parse2 } from './looks.mjs';
const flat = c => { const h = c.h * Math.PI / 180; return [c.l, c.c * Math.cos(h), c.c * Math.sin(h)]; }, round = ([l, a, b]) => ({ l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 }), far2 = (p, q) => (p[0] - q[0]) ** 2 + 2.2 * ((p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
const hexOf = c => css({ ...toRgb({ l: Math.min(1, Math.max(0, c.l)), c: c.c, h: c.h }), a: 1 }), turnBy = (a, b) => Math.abs((a - b + 540) % 360 - 180);
/** The handful of colours a photo is made of, each with the share of the photo it covers. */
export function colours(data, many = 9) {
  const dots = []; for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) dots.push(flat(toLch({ r: data[i], g: data[i + 1], b: data[i + 2], a: 1 }))); if (!dots.length) return [];
  const mid = [dots[dots.length >> 1]], gap = dots.map(() => 9); while (mid.length < many) { let best = 0; dots.forEach((d, i) => { gap[i] = Math.min(gap[i], far2(d, mid.at(-1))); if (gap[i] > gap[best]) best = i; }); if (gap[best] < 1e-4) break; mid.push(dots[best]); }        // starts far apart, so a small bright thing isn't lost
  let groups; for (let round_ = 0; round_ < 12; round_++) { groups = mid.map(() => [0, 0, 0, 0]); for (const d of dots) { let b = 0, n = 9; mid.forEach((m, i) => { const x = far2(d, m); if (x < n) { n = x; b = i; } }); const g = groups[b]; g[0] += d[0]; g[1] += d[1]; g[2] += d[2]; g[3]++; } groups.forEach((g, i) => { if (g[3]) mid[i] = [g[0] / g[3], g[1] / g[3], g[2] / g[3]]; }); }
  return mid.map((m, i) => ({ ...round(m), share: groups[i][3] / dots.length })).filter(c => c.share > .004).sort((a, b) => b.share - a.share);
}
/** How it feels apart from its colours: how light it is, and how much is going on from one dot to the next. */
export function manner(data, w, h) {
  const L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = toLch({ r: data[i * 4], g: data[i * 4 + 1], b: data[i * 4 + 2], a: 1 }).l; let edge = 0, n = 0; for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; edge += Math.hypot(L[i + 1] - L[i], L[i + w] - L[i]); n++; }
  const s = [...L].sort((a, b) => a - b), at = p => s[Math.floor(p * (s.length - 1))]; return { light: at(.5), span: at(.95) - at(.05), busy: Math.min(1, edge / n / .07) };
}
/** Six looks, in the same form as the pictures in pictures.json. */
export function fromPhoto(data, w, h) {
  const all = colours(data), { light, span, busy } = manner(data, w, h); if (!all.length) return [];
  const score = c => c.c * Math.min(1, .25 + c.share * 5) * (c.l > .22 && c.l < .95 ? 1 : .3), vivid = [...all].sort((a, b) => score(b) - score(a)), one = vivid[0], two = vivid.find(c => turnBy(c.h, one.h) > 38 && c.c > .035) || { ...one, h: (one.h + 28) % 360 };
  const pale = all.filter(c => c.l > .6).sort((a, b) => b.share * b.l - a.share * a.l)[0] || { ...all[0], l: .9 }, deep = all.filter(c => c.l < .45).sort((a, b) => b.share - a.share)[0] || { ...all[0], l: .2 }, big = all[0], grey = one.c < .03;
  const set = (c, l, most, least = 0) => ({ l, c: Math.min(most, Math.max(least, c.c)), h: c.h }), accent = (c, dark) => set(c, dark ? Math.min(.8, Math.max(.66, c.l)) : Math.min(.6, Math.max(.45, c.l)), .19, grey ? 0 : .07), soft = busy < .35, shape = { round: soft ? 18 : busy < .65 ? 10 : 4, border: soft ? 0 : 1, depth: soft ? .4 : span > .7 ? .3 : .12, hard: false, space: soft ? 1.15 : 1, size: 1, weight: 0 };
  const make = (name, see, page, card, ink, main, link, more = {}) => {
    const b = parse2(hexOf(page)), k = parse2(hexOf(card)), up = page.l < .55; let i = { ...ink }; for (let n = 0; n < 60 && Math.min(ratio(parse2(hexOf(i)), b), ratio(parse2(hexOf(i)), k)) < 8; n++) i = { ...i, l: Math.min(1, Math.max(0, i.l + (up ? .015 : -.015))), c: i.c * .97 }; const mixTo = (t, x = page) => round(flat(x).map((v, n) => v + (flat(i)[n] - v) * t));
    let l = { ...link }; for (let n = 0; n < 40 && ratio(parse2(hexOf(l)), b) < 4.6; n++) l = { ...l, l: l.l + (up ? .015 : -.015) }; return { name, see, page: hexOf(page), card: hexOf(card), ink: hexOf(i), main: hexOf(main), soft: hexOf(mixTo(.74)), link: hexOf(l), line: hexOf(mixTo(.16)), ...shape, font: 'sans', text: 'sans', wash: 'none', ...more };
  };
  const day = set(pale, .965, .022, grey ? 0 : .008), night = set(deep, .2, .035, grey ? 0 : .01), bold = { ...set(big.c > .04 ? big : one, big.l > .55 ? .82 : .36, .12, .04) }, mist = set(big, .9, .045, grey ? 0 : .015), darkInk = set(deep, .25, .04), lightInk = set(pale, .95, .02);
  const list = [make('Its light side', 'The palest part as the page, the strongest colour on the buttons.', day, set(pale, .995, .008), darkInk, accent(one), accent(one), { wash: soft ? 'glow' : 'none' }), make('Its dark side', 'The shadows as the page, the strongest colour lit up.', night, set(deep, .255, .04), lightInk, accent(one, 1), accent(one, 1), { wash: 'glow' }),
    make('Its biggest colour', 'What most of the photo is, all over the page.', bold, set(bold, bold.l + (bold.l > .55 ? .1 : .07), .09), bold.l > .55 ? darkInk : lightInk, bold.l > .55 ? set(deep, .3, .08) : accent(two, 1), bold.l > .55 ? darkInk : accent(two, 1), { border: 0 }), make('Its second colour', 'Same light, but the other colour does the talking.', mist, day, darkInk, accent(two), accent(two), { font: 'serif' }),
    make('Like a print of it', 'On paper, with thin lines and book type.', set(pale, .94, .03, grey ? 0 : .015), set(pale, .97, .02), darkInk, accent(one), accent(one), { font: 'serif', text: 'serif', round: 2, border: 1, depth: 0, wash: 'none' }), make('Like a poster of it', 'Its two strongest colours, thick lines, big titles.', set(two, .9, .09, grey ? 0 : .04), set(two, .97, .03), darkInk, accent(one), accent(one), { round: 0, border: 2.5, depth: .6, hard: true, size: 1.25, weight: 200 })];
  return light < .4 ? [list[1], list[0], ...list.slice(2)] : list;
}
