// Takes the feel of a website, a template, a skill or a DESIGN.md as one more look: its colours, corners, shadows, lines and type. Never its layout, text or pictures.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { parse, toLch, toRgb, css, LOOKS, meaning } from './looks.mjs';

const READ = /\.(css|scss|less|html?|mdx?|tsx?|jsx?|vue|svelte|astro|json|toml|ya?ml)$/i, SKIP = /^(node_modules|\.git|dist|build|\.next|coverage|tests?|__tests__)$/, MOST = 3e6;
/** All the text of a source. A website is its HTML and its style sheets, nothing is run. */
async function gather(from) {
  if (/^https?:/.test(from)) {
    const get = async (u, kind) => { const r = await fetch(u, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) matte', accept: kind } }); if (!r.ok) throw new Error(`${new URL(u).host} answered ${r.status}`); return { text: (await r.text()).slice(0, MOST), url: r.url }; };
    const { text, url } = await get(from, 'text/html'), sheets = [...text.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(l => /stylesheet/i.test(l)).map(l => /href\s*=\s*["']?([^"'\s>]+)/i.exec(l)?.[1]).filter(Boolean).slice(0, 10).map(h => new URL(h.replace(/&amp;/g, '&'), url).href).filter(h => /^https?:/.test(h));
    const css = await Promise.all(sheets.map(h => get(h, 'text/css').then(r => r.text, () => ''))); return { text: css.join('\n') + '\n' + text, name: new URL(url).hostname.replace(/^www\./, '') };
  }
  const f = path.resolve(from.replace(/^~(?=\/)/, os.homedir())), out = []; let size = 0; const walk = (p, deep) => { if (size > MOST || out.length > 400) return; const s = fs.statSync(p, { throwIfNoEntry: false }); if (!s) { if (p === f) throw new Error(`There is no ${from}`); return; } if (s.isDirectory()) { if (deep < 6) for (const n of fs.readdirSync(p).sort()) if (!SKIP.test(n)) walk(path.join(p, n), deep + 1); } else if (s.size < 1e6 && (p === f || READ.test(p))) { const t = fs.readFileSync(p, 'utf8'); out.push(t); size += t.length; } };
  walk(f, 0); const base = path.basename(f); return { text: out.join('\n'), name: /^(skill|design|readme|index|styles?|globals?)\b/i.test(base) ? path.basename(path.dirname(f)) : base.replace(/\.\w+$/, '') };
}
const num = v => { const m = /(-?[\d.]+)(px|rem|em|%)?/.exec(v || ''); return m ? parseFloat(m[1]) * (m[2] === 'rem' || m[2] === 'em' ? 16 : 1) : null; };
export function colour(v) {
  v = v.trim(); let m; if (m = /^#([\da-f]{3,8})\b/i.exec(v)) { let h = m[1]; if (h.length < 6) h = [...h].map(c => c + c).join(''); return toLch({ r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }); }
  if (/^rgba?\(/.test(v)) { const c = parse(v); return c && [c.r, c.g, c.b].every(Number.isFinite) ? toLch(c) : null; }
  if (m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/.exec(v)) return { l: +m[1] / (m[2] || +m[1] > 1 ? 100 : 1), c: +m[3], h: +m[4], a: 1 };
  if (m = /^(?:hsla?\()?\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(v)) { const [h, s, l] = [+m[1], m[2] / 100, m[3] / 100], f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return toLch({ r: f(0), g: f(8), b: f(4), a: 1 }); }
  return /^white\b/.test(v) ? { l: 1, c: 0, h: 0, a: 1 } : /^black\b/.test(v) ? { l: 0, c: 0, h: 0, a: 1 } : null;
}
const most = list => { const n = new Map(); for (const [v, w = 1] of list) n.set(v, (n.get(v) || 0) + w); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; };
const FONT = v => /mono|consol|courier|menlo/i.test(v) ? 'mono' : /rounded|nunito|quicksand|fredoka|baloo|comic/i.test(v) ? 'round' : /sans/i.test(v) ? null : /serif|georgia|times|palatino|garamond|playfair|fraunces|lora|tiempos|canela|charter|merriweather/i.test(v) ? 'serif' : /helvetica|grotesk|grotesque|neue|suisse/i.test(v) ? 'grotesk' : null;
const TW = { round: { none: 0, sm: 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24 }, shade: { sm: 3, md: 6, lg: 15, xl: 25, '2xl': 50 } };
/** The knobs that give a page this feel. */
export function feel(text) {
  const vars = {}, rules = []; text = text.replace(/\/\*[\s\S]*?\*\//g, ' ');
  for (const m of text.matchAll(/(--[\w-]+)["'`]?\s*:\s*["'`]?([^;}\n"'`]{1,200})/g)) if (!(m[1] in vars)) vars[m[1]] = m[2].trim();       // the first wins: that's the main theme, others follow
  const real = (v, n = 0) => n > 5 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g, (_, k, or) => real(vars[k] ?? or ?? '', n + 1));
  for (const m of text.matchAll(/([^{};]{1,400})\{([^{}]*)\}/g)) { const sel = m[1].trim().split('\n').at(-1).trim(); for (const d of m[2].matchAll(/([a-z-]+)\s*:\s*([^;]+)/gi)) rules.push([sel, d[1].toLowerCase(), real(d[2]).trim()]); }
  for (const m of text.matchAll(/(?:^|[\s"'`*-])(background(?:-color)?|color|border-radius|box-shadow|border(?:-width)?|font-family|letter-spacing|font-weight)["'`*]*\s*:\s*["'`*]*([^;}\n]{2,160})/gi)) rules.push(['', m[1].toLowerCase(), real(m[2]).trim()]);
  const of = p => rules.filter(r => p.test(r[1])), heads = s => /(^|[\s,.])h1\b|hero|display|headline/i.test(s), k = {};
  // light or dark, and how warm
  const named = Object.entries(vars).filter(([n]) => /^--(color-)?(background|bg|surface|canvas|page)(-(primary|base|default|1|0))?$/i.test(n)).map(([, v]) => colour(real(v))), body = rules.filter(r => /(^|[\s,])(body|html|:root)\b/.test(r[0]) && /^background/.test(r[1])).map(r => colour(r[2])), tw = [...text.matchAll(/(?:^|[\s"'`])bg-(white|black|(?:zinc|gray|neutral|slate|stone)-(\d+))(?=[\s"'`])/g)].map(m => ({ l: m[1] === 'white' ? 1 : m[1] === 'black' ? 0 : 1 - m[2] / 1000, c: /stone/.test(m[1]) ? .012 : 0, h: 70, a: 1 }));
  const ground = [...body, ...named].find(c => c && c.a > .5) || (tw.length ? tw[0] : null) || (() => { const g = of(/^background/).map(r => colour(r[2])).filter(c => c && c.a > .5 && c.c < .04); return g.length ? g.sort((a, b) => a.l - b.l)[g.length >> 1] : null; })();
  const hex = c => css(toRgb({ ...c, a: 1 })); if (ground) { k.page = hex(ground); if (ground.l < .4) k.dark = 1; if (ground.c > .003) { const warm = Math.cos((ground.h - 75) * Math.PI / 180) * Math.min(1, ground.c / .017); if (Math.abs(warm) > .15) k.warm = +warm.toFixed(2); } }
  const inks = [...rules.filter(r => /(^|[\s,])(body|html|:root)\b/.test(r[0]) && r[1] === 'color').map(r => colour(r[2])), ...Object.entries(vars).filter(([n]) => /^--(color-)?(foreground|text|ink|fg)(-(primary|base|default|1|0))?$/i.test(n)).map(([, v]) => colour(real(v)))].find(c => c && c.a > .5 && ground && Math.abs(c.l - ground.l) > .4); if (inks) k.ink = hex(inks);
  const cards = [...Object.entries(vars).filter(([n]) => /^--(color-)?(card|surface|panel|elevated)(-(primary|base|default|1|0|background|bg))?$/i.test(n)).map(([, v]) => colour(real(v))), ...rules.filter(r => /\.card\b|panel/.test(r[0]) && /^background/.test(r[1])).map(r => colour(r[2]))].find(c => c && c.a > .5 && ground && Math.abs(c.l - ground.l) < .3); if (cards) k.card = hex(cards);
  // the accent
  const loud = [...Object.entries(vars).filter(([n]) => /primary|accent|brand|action/i.test(n) && !/foreground|text/i.test(n)).map(([, v]) => [colour(real(v)), 6]), ...of(/^(background(-color)?|color|border-color|fill)$/).map(r => [colour(r[2]), /btn|button|link|\ba\b/.test(r[0]) ? 3 : 1])].filter(([c]) => c && c.a > .5 && c.c > .07 && c.l > .3 && c.l < .92), hue = most(loud.map(([c, w]) => [Math.round(c.h / 15) * 15 % 360, w]));
  if (hue != null) { const c = loud.filter(([c]) => Math.abs(((c.h - hue + 540) % 360) - 180) < 12).map(([c]) => c); if (c.length) { k.accent = Math.round(c.reduce((s, x) => s + x.h, 0) / c.length); if (Math.abs(k.accent - hue) > 20) k.accent = hue; const mid = c.map(x => x.c).sort((a, b) => a - b)[c.length >> 1]; k.main = hex(c.filter(x => x.c >= mid).sort((a, b) => a.c - b.c)[0]); delete k.accent; } } else if (ground && of(/color$/).length > 8) k.chroma = .25;
  // corners, shadows, lines, gradients
  const r = [...of(/^border-radius$/).map(x => num(x[2])), ...Object.entries(vars).filter(([n]) => /radius/.test(n)).map(([, v]) => num(real(v))), ...[...text.matchAll(/\brounded(?:-(none|sm|md|lg|xl|2xl|3xl))?(?=[\s"'`])/g)].map(m => TW.round[m[1]] ?? 4)].filter(v => v != null && v < 60); if (r.length) k.round = most(r.map(v => [Math.round(v)]));
  const shades = [...of(/^box-shadow$/).map(x => x[2]).filter(v => !/^(none|inherit|0 0 0|inset)/.test(v)).map(v => v.replace(/(rgba?|hsla?|oklch)\([^)]*\)|#[\da-f]+/gi, '').match(/-?[\d.]+(?=px|rem|\b)/g)?.map(Number) || []).filter(n => n.length > 2), ...[...text.matchAll(/\bshadow-(sm|md|lg|xl|2xl)(?=[\s"'`])/g)].map(m => [0, 2, TW.shade[m[1]]])], hard = shades.filter(n => !n[2] && Math.max(Math.abs(n[0]), Math.abs(n[1])) >= 2).length;
  if (hard > shades.length / 3 && hard) { k.shadow = 'hard'; k.depth = .8; } else if (shades.length) { const b = shades.map(n => n[2]).sort((a, c) => a - c)[shades.length >> 1]; k.shadow = b < 2 ? 'none' : 'soft'; if (b >= 2) k.depth = +Math.min(1, b / 40).toFixed(2); } else if (rules.length > 20) k.shadow = 'none';
  const lines = [...of(/^border(-width|-top|-bottom)?$/).map(x => num(x[2])), ...[...text.matchAll(/\bborder(?:-([248]))?(?=[\s"'`])/g)].map(m => +(m[1] || 1))].filter(v => v > 0 && v < 9); if (lines.length > 2) k.border = Math.min(4, Math.max(1, Math.round(most(lines.map(v => [v])))));
  if (rules.length > 20 && !/(linear|radial)-gradient|bg-gradient/.test(text)) k.flat = 1; if (/feTurbulence|grain|noise\.(png|svg)/i.test(text)) k.grain = .4; if ((text.match(/backdrop-filter\s*:\s*blur|backdrop-blur/g) || []).length > 2) k.glass = .5;
  // type
  const head = [...rules.filter(x => heads(x[0]) && /^font(-family)?$/.test(x[1])).map(x => [FONT(x[2]), 4]), ...Object.entries(vars).filter(([n]) => /font.*(display|head|title|serif)/i.test(n)).map(([, v]) => [FONT(real(v)), 3]), ...of(/^font-family$/).filter(x => /(^|[\s,])(body|html)\b/.test(x[0])).map(x => [FONT(x[2]), 2]), ...[...text.matchAll(/\bfont-(serif|mono)(?=[\s"'`])/g)].map(m => [m[1], .2])].filter(([f]) => f), font = most(head); if (font) k.font = font;
  const h1 = rules.filter(x => /(^|[\s,.])h1\b/.test(x[0])), size = Math.max(0, ...h1.filter(x => x[1] === 'font-size').map(x => num(x[2].split(',').at(-1))).filter(v => v < 160)); if (size) k.size = +Math.min(1.6, Math.max(.8, size / 46)).toFixed(2);
  const w = h1.filter(x => x[1] === 'font-weight').map(x => /bold/.test(x[2]) ? 700 : num(x[2])).filter(Boolean); if (w.length && Math.abs(w[0] - 700) >= 100) k.weight = Math.max(-300, Math.min(200, w[0] - 700)); const tight = [...h1.filter(x => x[1] === 'letter-spacing').map(x => /em/.test(x[2]) ? parseFloat(x[2]) : null), /\btracking-tight(er)?\b/.test(text) ? -.025 : null].find(v => v); if (tight && Math.abs(tight) < .2) k.tracking = tight;
  return { k, values: rules.length + Object.keys(vars).length };
}
/** What somebody sees, in one sentence, and in design words. */
export function describe(k) {
  const see = [k.dark ? 'dark' : 'light', k.warm > .3 ? 'warm' : k.warm < -.3 ? 'cool' : '', !k.main ? 'almost no colour' : '', k.round >= 14 ? 'very round' : k.round <= 2 && k.round != null ? 'square corners' : '', k.shadow === 'hard' ? 'hard shadows' : k.shadow === 'none' ? 'flat' : k.depth > .5 ? 'deep soft shadows' : '', k.border >= 2 ? 'thick lines' : k.border ? 'thin lines' : '', { serif: 'bookish type', mono: 'typewriter-like type', round: 'round type', grotesk: 'plain strong type' }[k.font] || ''].filter(Boolean).slice(0, 5).join(', ');
  const terms = [k.page ? `${k.page} page` : k.dark ? 'dark theme' : 'light theme', k.warm > .15 ? 'warm neutrals' : k.warm < -.15 ? 'cool neutrals' : 'pure neutrals', k.main ? `${k.main} as the one accent` : 'no accent', k.round != null ? `${k.round}px radius` : '', k.shadow === 'none' ? 'no elevation' : k.shadow === 'hard' ? 'hard offset shadows' : k.shadow ? 'soft elevation' : '', k.border ? `${k.border}px borders` : '', k.font ? `${k.font} headings` : '', k.tracking < 0 ? 'tight tracking' : ''].filter(Boolean).join(', '); return { see: see[0].toUpperCase() + see.slice(1) + '.', terms };
}
export async function borrow(from) {
  const { text, name } = await gather(from); let { k, values } = feel(text);
  if (Object.keys(k).length < 3) { const m = meaning(text.slice(0, 4000)); if (!m.looks.length) throw new Error(`${name} has no styles in it that matte can read${/^https?:/.test(from) ? ' (it may build its page with scripts)' : ''}.`); k = { ...LOOKS[m.looks[0]].k, ...k }; }       // a skill in plain words, without values
  return { name: `Like ${name}`.slice(0, 60), ...describe(k), k, values };
}
/** Design sources that are on this computer already: skills, plugins and templates of the coding agents, and the project itself. */
export function sources(cwd = process.cwd(), home = os.homedir()) {
  const roots = [cwd, ...['.claude/skills', '.claude/plugins', '.config/opencode', '.codex/skills', '.agents/skills', '.cursor/skills'].map(d => path.join(home, d)), ...['.claude', '.opencode', '.agents', '.cursor'].map(d => path.join(cwd, d))], out = new Map(); let seen = 0;
  const walk = (d, deep) => { if (deep > 8 || seen > 20000) return; let list; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of list) { seen++; const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(node_modules|\.git|dist|build|\.next)$/.test(e.name)) walk(p, deep + 1); continue; } if (/^design(\.\w+)?\.md$/i.test(e.name) || /templates?|themes?|examples?|styles?/i.test(d.slice(-60)) && /\.(css|html|tsx)$/.test(e.name) || e.name === 'SKILL.md' && /design|ui|theme|brand|frontend|style/i.test(path.basename(d))) try { const s = fs.statSync(p).size; if (s > 300 && s < 4e5) { const f = feel(fs.readFileSync(p, 'utf8')); if (Object.keys(f.k).length > 3 && f.values > 8) out.set(e.name + s, { path: p, ...describe(f.k) }); } } catch { /* unreadable */ } } };
  for (const r of roots) walk(r, r === cwd ? 3 : 0); return [...out.values()].slice(0, 40);
}

/** Modern sites worth learning from. Only where to look: what they look like is read live. */
const SITES = (process.env.MATTE_SITES ?? 'linear.app stripe.com vercel.com mercury.com raycast.com posthog.com fly.io oxide.computer teenage.engineering clickhouse.com nothing.tech planetscale.com are.na gumroad.com sentry.io vitsoe.com pentagram.com basement.studio ableton.com gov.uk monocle.com press.stripe.com klim.co.nz itsnicethat.com readymag.com apple.com notion.com framer.com arc.net resend.com supabase.com cal.com attio.com ramp.com family.co cursor.com railway.com liveblocks.io clerk.com').split(/\s+/).filter(Boolean), WEEK = 6048e5; let reading;
/** What those sites look like now. Waits a few seconds at most, the slow ones are there the next time. */
export async function modern(keep, ms = 7000) {
  let had = []; try { had = JSON.parse(fs.readFileSync(keep, 'utf8')).filter(x => SITES.includes(x.site) && Date.now() - x.at < WEEK); } catch { /* first time */ }
  const list = [...had], left = SITES.filter(s => !had.some(x => x.site === s)); if (!left.length) return list;
  reading ||= { list, done: Promise.all(left.map(async site => { try { const { name, see, k } = await borrow(/^https?:/.test(site) ? site : 'https://' + site); if (k.page && k.main) list.push({ site, name, see, k, at: Date.now() }); } catch { /* it's down or turns programs away */ } })).then(() => { reading = null; try { fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.writeFileSync(keep, JSON.stringify(list)); } catch { /* read again next time */ } }) };
  const now = reading; if (ms) await Promise.race([now.done, new Promise(r => setTimeout(r, ms).unref())]); return [...now.list];
}
